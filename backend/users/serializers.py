from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from colleges.models import College
from .models import Interest, Notification, OrganizerProfile, StudentProfile, User


class InterestSerializer(serializers.ModelSerializer):
    class Meta:
        model = Interest
        fields = ("id", "name", "slug", "description")


class CollegeMiniSerializer(serializers.ModelSerializer):
    class Meta:
        model = College
        fields = ("id", "name", "short_name", "city", "state")


class StudentProfileSerializer(serializers.ModelSerializer):
    college_detail = CollegeMiniSerializer(source="college", read_only=True)
    interests_detail = InterestSerializer(source="interests", many=True, read_only=True)
    interest_ids = serializers.PrimaryKeyRelatedField(
        queryset=Interest.objects.all(),
        many=True,
        write_only=True,
        required=False,
        source="interests",
    )

    class Meta:
        model = StudentProfile
        fields = (
            "id",
            "college",
            "college_detail",
            "department",
            "year_of_study",
            "city",
            "bio",
            "interests_detail",
            "interest_ids",
            "created_at",
            "updated_at",
        )


class OrganizerProfileSerializer(serializers.ModelSerializer):
    college_detail = CollegeMiniSerializer(source="college", read_only=True)

    class Meta:
        model = OrganizerProfile
        fields = (
            "id",
            "college",
            "college_detail",
            "organization_name",
            "designation",
            "city",
            "website",
            "bio",
            "is_verified",
            "created_at",
            "updated_at",
        )


class UserSerializer(serializers.ModelSerializer):
    student_profile = StudentProfileSerializer(read_only=True)
    organizer_profile = OrganizerProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "full_name",
            "role",
            "phone",
            "is_active",
            "student_profile",
            "organizer_profile",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "email", "role", "is_active", "created_at", "updated_at")


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    full_name = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, min_length=6)
    confirm_password = serializers.CharField(write_only=True, min_length=6, required=False)
    role = serializers.ChoiceField(choices=[("student", "Student"), ("organizer", "Organizer")], default="student")
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True)

    # Optional profile fields collected at signup
    college = serializers.PrimaryKeyRelatedField(queryset=College.objects.all(), required=False, allow_null=True)
    department = serializers.CharField(max_length=120, required=False, allow_blank=True)
    year_of_study = serializers.IntegerField(min_value=1, max_value=5, required=False, allow_null=True)
    city = serializers.CharField(max_length=100, required=False, allow_blank=True)
    interest_ids = serializers.PrimaryKeyRelatedField(
        queryset=Interest.objects.all(),
        many=True,
        required=False,
    )
    organization_name = serializers.CharField(max_length=160, required=False, allow_blank=True)
    designation = serializers.CharField(max_length=100, required=False, allow_blank=True)

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email=email).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return email

    def validate(self, attrs):
        if "confirm_password" in attrs and attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        validate_password(attrs["password"])
        return attrs

    def create(self, validated_data):
        interest_ids = validated_data.pop("interest_ids", [])
        college = validated_data.pop("college", None)
        department = validated_data.pop("department", "")
        year_of_study = validated_data.pop("year_of_study", None)
        city = validated_data.pop("city", "")
        org_name = validated_data.pop("organization_name", "")
        designation = validated_data.pop("designation", "")
        validated_data.pop("confirm_password", None)
        password = validated_data.pop("password")

        user = User.objects.create_user(
            password=password,
            **validated_data,
        )

        if user.role == User.Role.STUDENT:
            profile = StudentProfile.objects.create(
                user=user,
                college=college,
                department=department,
                year_of_study=year_of_study,
                city=city or (college.city if college else ""),
            )
            if interest_ids:
                profile.interests.set(interest_ids)
        elif user.role == User.Role.ORGANIZER:
            OrganizerProfile.objects.create(
                user=user,
                college=college,
                organization_name=org_name or f"{user.full_name}'s Event Team",
                designation=designation or "Organizer",
                city=city or (college.city if college else ""),
            )

        Notification.objects.create(
            user=user,
            title="Welcome to EventSphere!",
            message=(
                "Complete your interests to get personalized AI event recommendations."
                if user.role == User.Role.STUDENT
                else "Start publishing college events. New submissions are reviewed by admins before going live."
            ),
            notification_type=Notification.NotificationType.SUCCESS,
            link="/profile" if user.role == User.Role.STUDENT else "/organizer-dashboard",
        )
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs.get("email", "").strip().lower()
        password = attrs.get("password", "")
        user = authenticate(username=email, password=password)
        if not user:
            raise serializers.ValidationError("Invalid email or password.")
        if not user.is_active:
            raise serializers.ValidationError("This account has been deactivated. Contact support.")
        attrs["user"] = user
        return attrs


class ProfileUpdateSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150, required=False)
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True)
    college = serializers.PrimaryKeyRelatedField(queryset=College.objects.all(), required=False, allow_null=True)
    department = serializers.CharField(max_length=120, required=False, allow_blank=True)
    year_of_study = serializers.IntegerField(min_value=1, max_value=5, required=False, allow_null=True)
    city = serializers.CharField(max_length=100, required=False, allow_blank=True)
    bio = serializers.CharField(required=False, allow_blank=True)
    interest_ids = serializers.PrimaryKeyRelatedField(
        queryset=Interest.objects.all(),
        many=True,
        required=False,
    )
    organization_name = serializers.CharField(max_length=160, required=False, allow_blank=True)
    designation = serializers.CharField(max_length=100, required=False, allow_blank=True)
    website = serializers.URLField(required=False, allow_blank=True)

    def update(self, instance: User, validated_data):
        if "full_name" in validated_data:
            instance.full_name = validated_data["full_name"]
        if "phone" in validated_data:
            instance.phone = validated_data["phone"]
        instance.save()

        if instance.role == User.Role.STUDENT:
            profile, _ = StudentProfile.objects.get_or_create(user=instance)
            for field in ("college", "department", "year_of_study", "city", "bio"):
                if field in validated_data:
                    setattr(profile, field, validated_data[field])
            profile.save()
            if "interest_ids" in validated_data:
                profile.interests.set(validated_data["interest_ids"])
        elif instance.role == User.Role.ORGANIZER:
            profile, _ = OrganizerProfile.objects.get_or_create(user=instance)
            for field in ("college", "organization_name", "designation", "city", "website", "bio"):
                if field in validated_data:
                    setattr(profile, field, validated_data[field])
            profile.save()
        return instance


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()


class ResetPasswordConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(min_length=6, write_only=True)

    def validate_new_password(self, value):
        validate_password(value)
        return value


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ("id", "title", "message", "notification_type", "link", "is_read", "created_at")
