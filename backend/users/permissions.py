from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):
    """Allow access only to users with the admin role."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.role == "admin" or request.user.is_superuser)
        )


class IsOrganizerRole(BasePermission):
    """Allow access only to users with the organizer role."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == "organizer"
        )


class IsOrganizerOrAdmin(BasePermission):
    """Allow access to event organizers or platform admins."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.role in ("organizer", "admin") or request.user.is_superuser)
        )


class IsStudentRole(BasePermission):
    """Allow access only to students."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == "student"
        )


class IsEventOwnerOrAdmin(BasePermission):
    """Object-level permission: organizers manage only their own events; admins manage all."""

    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.role == "admin" or request.user.is_superuser:
            return True
        return obj.organizer_id == request.user.id
