from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from events.serializers import EventSerializer
from registrations.models import Bookmark, Registration
from .engine import get_recommendations_for_user


class RecommendationListView(APIView):
    """GET /api/recommendations/ — AI personalized event recommendations."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        try:
            limit = min(max(int(request.query_params.get("limit", 8)), 1), 20)
        except ValueError:
            limit = 8

        rec_data = get_recommendations_for_user(request.user, limit=limit)

        reg_map, bm_map = {}, {}
        if request.user.is_authenticated:
            reg_map = dict(
                Registration.objects.filter(
                    student=request.user, status=Registration.Status.REGISTERED
                ).values_list("event_id", "id")
            )
            bm_map = dict(
                Bookmark.objects.filter(student=request.user).values_list("event_id", "id")
            )

        ctx = {"request": request, "reg_map": reg_map, "bookmark_map": bm_map}
        serialized = []
        for item in rec_data["results"]:
            ev_data = EventSerializer(item["event"], context=ctx).data
            ev_data["match_score"] = item["match_score"]
            ev_data["cosine_similarity"] = item["cosine_similarity"]
            ev_data["match_reasons"] = item["reasons"]
            serialized.append(ev_data)

        return Response(
            {
                "success": True,
                "algorithm": rec_data["algorithm"],
                "personalized": rec_data["personalized"],
                "interests_used": rec_data["interests_used"],
                "city_preference": rec_data.get("city_preference", ""),
                "interactions_analyzed": rec_data.get("interactions_analyzed", 0),
                "results": serialized,
            }
        )
