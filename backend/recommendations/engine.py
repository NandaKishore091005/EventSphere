"""Content-Based Event Recommendation Engine using TF-IDF & Cosine Similarity."""
from __future__ import annotations

import numpy as np
import pandas as pd
from django.db.models import Count, Q
from django.utils import timezone
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from events.models import Event
from registrations.models import Bookmark, EventInteraction, Registration


def _build_event_document(event: Event) -> str:
    """Create weighted text corpus string for an event."""
    tags = (event.tags or "").replace(",", " ")
    cat = event.category.name if event.category_id else ""
    college = event.college.name if event.college_id else ""
    parts = [
        event.title,
        event.title,
        cat,
        cat,
        cat,
        tags,
        tags,
        event.short_description or "",
        event.description or "",
        college,
        event.city or "",
    ]
    return " ".join(p for p in parts if p).strip()


def _build_user_profile_document(user, registered_events, bookmarked_events, viewed_interactions):
    """Build weighted text profile from explicit interests + interaction history."""
    chunks = []
    explicit_interests = []
    user_city = ""

    profile = getattr(user, "student_profile", None)
    if profile:
        explicit_interests = list(profile.interests.values_list("name", flat=True))
        for name in explicit_interests:
            chunks.extend([name, name, name])
        if profile.department:
            chunks.append(profile.department)
        if profile.bio:
            chunks.append(profile.bio)
        user_city = (profile.city or (profile.college.city if profile.college else "")).strip()

    # Add historical interaction signal (registered > bookmarked > viewed)
    for ev in registered_events:
        text = f"{ev.category.name} {(ev.tags or '').replace(',', ' ')} {ev.title}"
        chunks.extend([text] * 3)

    for ev in bookmarked_events:
        text = f"{ev.category.name} {(ev.tags or '').replace(',', ' ')} {ev.title}"
        chunks.extend([text] * 2)

    for inter in viewed_interactions[:15]:
        ev = inter.event
        text = f"{ev.category.name} {(ev.tags or '').replace(',', ' ')}"
        chunks.append(text)

    return " ".join(chunks).strip(), explicit_interests, user_city


def get_recommendations_for_user(user, limit: int = 8) -> dict:
    """
    Generate personalized event recommendations ranked by TF-IDF cosine similarity,
    interaction history, location preference, upcoming dates, and seat availability.
    """
    now = timezone.now()
    events_qs = (
        Event.objects.filter(status=Event.Status.APPROVED)
        .select_related("category", "college", "organizer", "organizer__organizer_profile")
        .annotate(_registered_count=Count("registrations", filter=Q(registrations__status="registered")))
    )
    all_events = list(events_qs)

    if not all_events:
        return {
            "algorithm": "TF-IDF Vectorization + Cosine Similarity",
            "personalized": False,
            "interests_used": [],
            "results": [],
        }

    # Gather student context
    is_authenticated_student = bool(user and user.is_authenticated)
    registered_ids = set()
    registered_events = []
    bookmarked_events = []
    viewed_interactions = []

    if is_authenticated_student:
        regs = (
            Registration.objects.filter(student=user, status=Registration.Status.REGISTERED)
            .select_related("event", "event__category")
        )
        registered_events = [r.event for r in regs]
        registered_ids = {ev.id for ev in registered_events}

        bms = Bookmark.objects.filter(student=user).select_related("event", "event__category")
        bookmarked_events = [b.event for b in bms]

        viewed_interactions = list(
            EventInteraction.objects.filter(
                student=user,
                interaction_type=EventInteraction.InteractionType.VIEW,
            )
            .select_related("event", "event__category")
            .order_by("-created_at")[:20]
        )

    user_doc, explicit_interests, user_city = (
        _build_user_profile_document(user, registered_events, bookmarked_events, viewed_interactions)
        if is_authenticated_student
        else ("", [], "")
    )

    # Candidate dataframe (exclude already registered events)
    candidates = [e for e in all_events if e.id not in registered_ids]
    if not candidates:
        candidates = all_events

    df = pd.DataFrame(
        [
            {
                "event": e,
                "id": e.id,
                "doc": _build_event_document(e),
                "city": (e.city or "").lower(),
                "registered_count": getattr(e, "_registered_count", 0),
                "capacity": e.capacity or 1,
                "views_count": e.views_count or 0,
                "days_until": max((e.event_date - now).days, -30),
                "open_deadline": e.registration_deadline >= now,
            }
            for e in candidates
        ]
    )

    # TF-IDF + Cosine Similarity calculation
    personalized = bool(user_doc)
    if personalized:
        corpus = df["doc"].tolist() + [user_doc]
        vectorizer = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            max_features=3000,
            sublinear_tf=True,
        )
        tfidf_matrix = vectorizer.fit_transform(corpus)
        user_vec = tfidf_matrix[-1]
        event_vecs = tfidf_matrix[:-1]
        cos_scores = cosine_similarity(user_vec, event_vecs).flatten()
    else:
        cos_scores = np.zeros(len(df), dtype=float)

    # Contextual scoring (location, upcoming date, open seats, mild popularity)
    max_pop = max((df["registered_count"] * 3 + df["views_count"]).max(), 1)
    pop_scores = ((df["registered_count"] * 3 + df["views_count"]) / max_pop).to_numpy(dtype=float)

    final_scores = []
    reasons_list = []

    user_city_lower = user_city.lower()
    lower_interests = [(name, name.lower()) for name in explicit_interests]
    past_categories = {e.category.name for e in registered_events + bookmarked_events if e.category_id}

    for idx, row in df.iterrows():
        ev = row["event"]
        sim = float(cos_scores[idx])
        seats_left = max(row["capacity"] - row["registered_count"], 0)
        seat_ratio = seats_left / max(row["capacity"], 1)

        city_boost = 0.15 if (user_city_lower and row["city"] == user_city_lower) else 0.0
        upcoming_boost = 0.0
        if row["open_deadline"] and 0 <= row["days_until"] <= 60:
            upcoming_boost = 0.10 * (1.0 - (row["days_until"] / 70.0))
        seat_boost = 0.05 * seat_ratio if seats_left > 0 else -0.25
        pop_boost = 0.08 * float(pop_scores[idx])

        if personalized:
            # Blend cosine similarity heavily with contextual signals
            raw_score = (0.72 * sim) + city_boost + upcoming_boost + seat_boost + pop_boost
        else:
            raw_score = (0.55 * float(pop_scores[idx])) + upcoming_boost + (0.15 if seats_left > 0 else -0.2)

        # Build human-readable explanations
        reasons = []
        ev_text_lower = row["doc"].lower()
        matched_interest = None
        for orig_name, low_name in lower_interests:
            tokens = [t for t in low_name.replace("&", " ").replace("/", " ").split() if len(t) > 2]
            if low_name in ev_text_lower or any(t in ev_text_lower for t in tokens):
                matched_interest = orig_name
                break
        if matched_interest:
            reasons.append(f"Matches your interest in {matched_interest}")
        if ev.category.name in past_categories and personalized:
            reasons.append(f"Similar to {ev.category.name} events you explored")
        if user_city_lower and row["city"] == user_city_lower:
            reasons.append(f"Happening in your city ({ev.city})")
        if row["open_deadline"] and seats_left > 0:
            if row["days_until"] <= 14 and row["days_until"] >= 0:
                reasons.append("Coming up soon with open seats")
            elif not reasons:
                reasons.append("Trending & open for registration")
        if not reasons:
            reasons.append("Popular across partner colleges")

        final_scores.append(raw_score)
        reasons_list.append(reasons[:3])

    df["cos_sim"] = cos_scores
    df["score"] = final_scores
    df["reasons"] = reasons_list
    df = df.sort_values(by=["score", "cos_sim", "registered_count"], ascending=[False, False, False]).head(limit)

    max_score = max(float(df["score"].max()), 0.001)
    min_score = float(df["score"].min())

    results = []
    for _, row in df.iterrows():
        ev = row["event"]
        if personalized and row["cos_sim"] > 0:
            # Friendly percentage derived directly from cosine similarity + contextual match
            normalized = (float(row["score"]) - min_score) / max(max_score - min_score, 0.001)
            match_pct = int(min(98, max(58, round(58 + (normalized * 32) + (float(row["cos_sim"]) * 12)))))
        else:
            match_pct = int(min(95, max(50, round((float(row["score"]) / max_score) * 85))))

        results.append(
            {
                "event": ev,
                "match_score": match_pct,
                "cosine_similarity": round(float(row["cos_sim"]), 4),
                "reasons": row["reasons"],
            }
        )

    return {
        "algorithm": "TF-IDF Vectorization + Cosine Similarity",
        "personalized": personalized,
        "interests_used": explicit_interests,
        "city_preference": user_city,
        "interactions_analyzed": len(registered_events) + len(bookmarked_events) + len(viewed_interactions),
        "results": results,
    }
