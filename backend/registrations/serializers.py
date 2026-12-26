from rest_framework import serializers
from events.serializers import EventSerializer
from .models import Bookmark, Registration


class RegistrationSerializer(serializers.ModelSerializer):
    event_detail = EventSerializer(source="event", read_only=True)
    student_name = serializers.CharField(source="student.full_name", read_only=True)
    student_email = serializers.EmailField(source="student.email", read_only=True)

    class Meta:
        model = Registration
        fields = (
            "id",
            "student",
            "student_name",
            "student_email",
            "event",
            "event_detail",
            "status",
            "notes",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "student", "status", "created_at", "updated_at")


class BookmarkSerializer(serializers.ModelSerializer):
    event_detail = EventSerializer(source="event", read_only=True)

    class Meta:
        model = Bookmark
        fields = ("id", "student", "event", "event_detail", "created_at")
        read_only_fields = ("id", "student", "created_at")
