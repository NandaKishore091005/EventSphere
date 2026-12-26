from rest_framework import serializers
from colleges.models import College
from .models import Event, EventCategory


class EventCategorySerializer(serializers.ModelSerializer):
    events_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = EventCategory
        fields = ("id", "name", "slug", "icon", "color", "description", "events_count", "created_at", "updated_at")


class EventSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_color = serializers.CharField(source="category.color", read_only=True)
    category_icon = serializers.CharField(source="category.icon", read_only=True)
    college_name = serializers.CharField(source="college.name", read_only=True)
    college_short_name = serializers.CharField(source="college.short_name", read_only=True)
    organizer_name = serializers.CharField(source="organizer.full_name", read_only=True)
    organizer_email = serializers.EmailField(source="organizer.email", read_only=True)
    organizer_org = serializers.SerializerMethodField()
    registered_count = serializers.SerializerMethodField()
    available_seats = serializers.SerializerMethodField()
    is_registration_open = serializers.SerializerMethodField()
    is_bookmarked = serializers.SerializerMethodField()
    is_registered = serializers.SerializerMethodField()
    user_registration_id = serializers.SerializerMethodField()
    user_bookmark_id = serializers.SerializerMethodField()
    display_poster = serializers.SerializerMethodField()

    class Meta:
        model = Event
        fields = (
            "id",
            "title",
            "slug",
            "short_description",
            "description",
            "category",
            "category_name",
            "category_color",
            "category_icon",
            "college",
            "college_name",
            "college_short_name",
            "organizer",
            "organizer_name",
            "organizer_email",
            "organizer_org",
            "poster",
            "poster_url",
            "display_poster",
            "event_date",
            "end_date",
            "venue",
            "city",
            "registration_deadline",
            "capacity",
            "entry_fee",
            "status",
            "is_featured",
            "tags",
            "views_count",
            "rejection_reason",
            "approved_at",
            "registered_count",
            "available_seats",
            "is_registration_open",
            "is_bookmarked",
            "is_registered",
            "user_registration_id",
            "user_bookmark_id",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "slug",
            "organizer",
            "status",
            "is_featured",
            "views_count",
            "rejection_reason",
            "approved_at",
            "created_at",
            "updated_at",
        )

    def get_organizer_org(self, obj):
        profile = getattr(obj.organizer, "organizer_profile", None)
        return profile.organization_name if profile and profile.organization_name else obj.college.short_name

    def get_registered_count(self, obj):
        return obj.registered_count

    def get_available_seats(self, obj):
        return obj.available_seats

    def get_is_registration_open(self, obj):
        return obj.is_registration_open

    def get_is_bookmarked(self, obj):
        bookmark_map = self.context.get("bookmark_map")
        if bookmark_map is not None:
            return obj.id in bookmark_map
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            return obj.bookmarked_by.filter(student=request.user).exists()
        return False

    def get_user_bookmark_id(self, obj):
        bookmark_map = self.context.get("bookmark_map")
        if bookmark_map is not None:
            return bookmark_map.get(obj.id)
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            bm = obj.bookmarked_by.filter(student=request.user).first()
            return bm.id if bm else None
        return None

    def get_is_registered(self, obj):
        reg_map = self.context.get("reg_map")
        if reg_map is not None:
            return obj.id in reg_map
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            return obj.registrations.filter(student=request.user, status="registered").exists()
        return False

    def get_user_registration_id(self, obj):
        reg_map = self.context.get("reg_map")
        if reg_map is not None:
            return reg_map.get(obj.id)
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            reg = obj.registrations.filter(student=request.user, status="registered").first()
            return reg.id if reg else None
        return None

    def get_display_poster(self, obj):
        request = self.context.get("request")
        if obj.poster:
            url = obj.poster.url
            return request.build_absolute_uri(url) if request else url
        return obj.poster_url or "/posters/default-event.svg"

    def validate(self, attrs):
        event_date = attrs.get("event_date", getattr(self.instance, "event_date", None))
        end_date = attrs.get("end_date", getattr(self.instance, "end_date", None))
        deadline = attrs.get("registration_deadline", getattr(self.instance, "registration_deadline", None))
        capacity = attrs.get("capacity", getattr(self.instance, "capacity", 1))
        if capacity is not None and capacity < 1:
            raise serializers.ValidationError({"capacity": "Capacity must be at least 1 seat."})
        if end_date and event_date and end_date < event_date:
            raise serializers.ValidationError({"end_date": "End date cannot be earlier than event date."})
        if deadline and event_date and deadline > event_date:
            raise serializers.ValidationError(
                {"registration_deadline": "Registration deadline must be on or before the event date."}
            )
        return attrs
