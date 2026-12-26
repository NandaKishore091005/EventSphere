from rest_framework import serializers
from .models import College


class CollegeSerializer(serializers.ModelSerializer):
    events_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = College
        fields = (
            "id",
            "name",
            "short_name",
            "city",
            "state",
            "website",
            "description",
            "logo_url",
            "events_count",
            "created_at",
            "updated_at",
        )
