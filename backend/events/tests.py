"""Comprehensive API and ML recommendation tests for EventSphere."""
from datetime import timedelta
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from colleges.models import College
from events.models import Event, EventCategory
from recommendations.engine import get_recommendations_for_user
from registrations.models import Bookmark, Registration
from users.models import Interest, StudentProfile, User


class EventSphereAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.college = College.objects.create(
            name="Test Tech Institute", short_name="TTI", city="Hyderabad", state="Telangana"
        )
        self.cat_ai = EventCategory.objects.create(name="Hackathon", slug="hackathon")
        self.cat_art = EventCategory.objects.create(name="Cultural Festival", slug="cultural-festival")
        self.interest_ai = Interest.objects.create(name="Artificial Intelligence", slug="ai")
        self.interest_music = Interest.objects.create(name="Music & Dance", slug="music-dance")

        self.admin = User.objects.create_superuser(
            email="admin@test.edu", password="Password@123", full_name="Admin User"
        )
        self.org1 = User.objects.create_user(
            email="org1@test.edu", password="Password@123", full_name="Org One", role="organizer"
        )
        self.org2 = User.objects.create_user(
            email="org2@test.edu", password="Password@123", full_name="Org Two", role="organizer"
        )
        self.student = User.objects.create_user(
            email="student@test.edu", password="Password@123", full_name="Student One", role="student"
        )
        sp = StudentProfile.objects.create(user=self.student, college=self.college, city="Hyderabad")
        sp.interests.add(self.interest_ai)

        self.student_music = User.objects.create_user(
            email="music@test.edu", password="Password@123", full_name="Music Student", role="student"
        )
        sp2 = StudentProfile.objects.create(user=self.student_music, college=self.college, city="Mumbai")
        sp2.interests.add(self.interest_music)

        now = timezone.now()
        self.approved_event = Event.objects.create(
            title="AI & Machine Learning Hackathon",
            description="Build artificial intelligence, deep learning, and NLP models with Python and scikit-learn.",
            category=self.cat_ai,
            college=self.college,
            organizer=self.org1,
            event_date=now + timedelta(days=10),
            registration_deadline=now + timedelta(days=7),
            venue="Auditorium",
            city="Hyderabad",
            capacity=2,
            status="approved",
            tags="artificial intelligence,machine learning,python,hackathon",
        )
        self.music_event = Event.objects.create(
            title="Campus Music & Dance Night",
            description="Live music bands, hip-hop dance battles, acoustic singing and cultural stage shows.",
            category=self.cat_art,
            college=self.college,
            organizer=self.org1,
            event_date=now + timedelta(days=12),
            registration_deadline=now + timedelta(days=9),
            venue="Amphitheatre",
            city="Mumbai",
            capacity=50,
            status="approved",
            tags="music,dance,cultural festival,concert,singing",
        )
        self.pending_event = Event.objects.create(
            title="Pending Secret Event",
            description="Should not appear publicly until approved.",
            category=self.cat_ai,
            college=self.college,
            organizer=self.org1,
            event_date=now + timedelta(days=20),
            registration_deadline=now + timedelta(days=15),
            venue="Lab",
            city="Hyderabad",
            capacity=10,
            status="pending",
        )
        self.expired_event = Event.objects.create(
            title="Expired Deadline Event",
            description="Deadline already passed.",
            category=self.cat_ai,
            college=self.college,
            organizer=self.org1,
            event_date=now + timedelta(days=5),
            registration_deadline=now - timedelta(days=1),
            venue="Hall",
            city="Hyderabad",
            capacity=10,
            status="approved",
        )

    def test_register_and_login_student(self):
        res = self.client.post(
            "/api/auth/register/",
            {
                "email": "newstudent@test.edu",
                "full_name": "New Student",
                "password": "StrongPassword!1",
                "confirm_password": "StrongPassword!1",
                "role": "student",
                "college": self.college.id,
                "interest_ids": [self.interest_ai.id],
            },
            format="json",
        )
        self.assertEqual(res.status_code, 201)
        self.assertIn("tokens", res.data)

        login = self.client.post(
            "/api/auth/login/",
            {"email": "newstudent@test.edu", "password": "StrongPassword!1"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        self.assertIn("access", login.data["tokens"])

    def test_only_approved_events_are_public(self):
        res = self.client.get("/api/events/")
        self.assertEqual(res.status_code, 200)
        titles = [e["title"] for e in res.data["results"]]
        self.assertIn("AI & Machine Learning Hackathon", titles)
        self.assertNotIn("Pending Secret Event", titles)

    def test_search_and_city_filter(self):
        res = self.client.get("/api/events/?search=Machine+Learning&city=Hyderabad")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data["results"]), 1)
        self.assertEqual(res.data["results"][0]["title"], "AI & Machine Learning Hackathon")

    def test_organizer_creates_pending_event_and_admin_approves(self):
        self.client.force_authenticate(user=self.org1)
        now = timezone.now()
        create = self.client.post(
            "/api/events/",
            {
                "title": "New Robotics Lab",
                "description": "Hands on robotics workshop.",
                "category": self.cat_ai.id,
                "college": self.college.id,
                "event_date": (now + timedelta(days=15)).isoformat(),
                "registration_deadline": (now + timedelta(days=10)).isoformat(),
                "venue": "Room 201",
                "city": "Hyderabad",
                "capacity": 40,
            },
            format="json",
        )
        self.assertEqual(create.status_code, 201)
        event_id = create.data["id"]
        self.assertEqual(create.data["status"], "pending")

        # Student cannot approve or access admin dashboard
        self.client.force_authenticate(user=self.student)
        self.assertEqual(self.client.get("/api/admin/dashboard/").status_code, 403)
        self.assertEqual(self.client.post(f"/api/admin/events/{event_id}/approve/").status_code, 403)

        # Admin approves
        self.client.force_authenticate(user=self.admin)
        approve = self.client.post(f"/api/admin/events/{event_id}/approve/")
        self.assertEqual(approve.status_code, 200)
        self.assertEqual(approve.data["event"]["status"], "approved")

    def test_organizer_cannot_edit_other_organizers_event(self):
        self.client.force_authenticate(user=self.org2)
        res = self.client.patch(
            f"/api/events/{self.approved_event.id}/",
            {"title": "Hacked Title"},
            format="json",
        )
        self.assertEqual(res.status_code, 403)

    def test_registration_duplicate_deadline_and_capacity_checks(self):
        self.client.force_authenticate(user=self.student)

        # First registration succeeds
        r1 = self.client.post("/api/registrations/", {"event": self.approved_event.id}, format="json")
        self.assertEqual(r1.status_code, 201)

        # Duplicate blocked
        r_dup = self.client.post("/api/registrations/", {"event": self.approved_event.id}, format="json")
        self.assertEqual(r_dup.status_code, 409)

        # Deadline passed blocked
        r_exp = self.client.post("/api/registrations/", {"event": self.expired_event.id}, format="json")
        self.assertEqual(r_exp.status_code, 400)

        # Second student fills capacity (capacity=2)
        self.client.force_authenticate(user=self.student_music)
        r2 = self.client.post("/api/registrations/", {"event": self.approved_event.id}, format="json")
        self.assertEqual(r2.status_code, 201)

        # Third student blocked due to full capacity
        third = User.objects.create_user(email="third@test.edu", password="Password@123", full_name="Third", role="student")
        self.client.force_authenticate(user=third)
        r3 = self.client.post("/api/registrations/", {"event": self.approved_event.id}, format="json")
        self.assertEqual(r3.status_code, 400)
        self.assertIn("capacity", r3.data["message"].lower())

        # Student cancels registration -> seat reopens
        self.client.force_authenticate(user=self.student)
        reg_id = r1.data["registration"]["id"]
        cancel = self.client.delete(f"/api/registrations/{reg_id}/")
        self.assertEqual(cancel.status_code, 200)
        self.assertEqual(Registration.objects.get(pk=reg_id).status, "cancelled")

    def test_bookmarks_crud(self):
        self.client.force_authenticate(user=self.student)
        create = self.client.post("/api/bookmarks/", {"event": self.music_event.id}, format="json")
        self.assertEqual(create.status_code, 201)
        bm_id = create.data["bookmark"]["id"]
        self.assertEqual(Bookmark.objects.count(), 1)

        delete = self.client.delete(f"/api/bookmarks/{bm_id}/")
        self.assertEqual(delete.status_code, 200)
        self.assertEqual(Bookmark.objects.count(), 0)

    def test_tfidf_recommendation_engine_personalizes_by_interests(self):
        ai_recs = get_recommendations_for_user(self.student, limit=5)
        self.assertTrue(ai_recs["personalized"])
        self.assertEqual(ai_recs["results"][0]["event"].title, "AI & Machine Learning Hackathon")

        music_recs = get_recommendations_for_user(self.student_music, limit=5)
        self.assertTrue(music_recs["personalized"])
        self.assertEqual(music_recs["results"][0]["event"].title, "Campus Music & Dance Night")

        # Also test API endpoint
        self.client.force_authenticate(user=self.student)
        res = self.client.get("/api/recommendations/?limit=3")
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.data["personalized"])
        self.assertEqual(res.data["results"][0]["title"], "AI & Machine Learning Hackathon")
        self.assertGreater(res.data["results"][0]["cosine_similarity"], 0)
