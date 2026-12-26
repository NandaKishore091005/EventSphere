from django.db.models import Count, Q
from rest_framework import permissions, viewsets
from users.permissions import IsAdminRole
from .models import College
from .serializers import CollegeSerializer


class CollegeViewSet(viewsets.ModelViewSet):
    serializer_class = CollegeSerializer
    pagination_class = None

    def get_queryset(self):
        return College.objects.annotate(
            events_count=Count("events", filter=Q(events__status="approved"))
        ).order_by("name")

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [permissions.AllowAny()]
        return [IsAdminRole()]
