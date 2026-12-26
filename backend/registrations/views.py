from django.db import transaction
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.response import Response

from events.models import Event
from users.models import Notification
from .models import Bookmark, EventInteraction, Registration
from .serializers import BookmarkSerializer, RegistrationSerializer


class RegistrationViewSet(viewsets.ModelViewSet):
    serializer_class = RegistrationSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return (
            Registration.objects.filter(student=self.request.user)
            .select_related("event", "event__category", "event__college", "event__organizer")
            .order_by("-created_at")
        )

    def create(self, request, *args, **kwargs):
        event_id = request.data.get("event")
        notes = request.data.get("notes", "")
        if not event_id:
            return Response(
                {"success": False, "message": "Event ID is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            try:
                event = Event.objects.select_for_update().get(pk=event_id)
            except Event.DoesNotExist:
                return Response(
                    {"success": False, "message": "Event not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            if event.status != Event.Status.APPROVED:
                return Response(
                    {"success": False, "message": "Only approved events are open for registration."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if event.registration_deadline < timezone.now():
                return Response(
                    {"success": False, "message": "The registration deadline for this event has passed."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            existing = Registration.objects.filter(student=request.user, event=event).first()
            if existing and existing.status == Registration.Status.REGISTERED:
                return Response(
                    {"success": False, "message": "You are already registered for this event."},
                    status=status.HTTP_409_CONFLICT,
                )

            active_count = Registration.objects.filter(event=event, status=Registration.Status.REGISTERED).count()
            if active_count >= event.capacity:
                return Response(
                    {"success": False, "message": "Sorry, this event has reached full capacity."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if existing and existing.status == Registration.Status.CANCELLED:
                existing.status = Registration.Status.REGISTERED
                existing.notes = notes
                existing.save(update_fields=["status", "notes", "updated_at"])
                reg = existing
            else:
                reg = Registration.objects.create(
                    student=request.user,
                    event=event,
                    status=Registration.Status.REGISTERED,
                    notes=notes,
                )

            EventInteraction.objects.create(
                student=request.user,
                event=event,
                interaction_type=EventInteraction.InteractionType.REGISTER,
            )
            Notification.objects.create(
                user=request.user,
                title="Registration Confirmed",
                message=f"You're registered for '{event.title}' on {event.event_date.strftime('%d %b %Y')}.",
                notification_type=Notification.NotificationType.REGISTRATION,
                link=f"/events/{event.id}",
            )

        return Response(
            {
                "success": True,
                "message": f"Successfully registered for '{event.title}'!",
                "registration": RegistrationSerializer(reg, context={"request": request}).data,
            },
            status=status.HTTP_201_CREATED,
        )

    def destroy(self, request, *args, **kwargs):
        reg = self.get_object()
        if reg.status == Registration.Status.CANCELLED:
            return Response(
                {"success": False, "message": "This registration is already cancelled."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if reg.event.event_date <= timezone.now():
            return Response(
                {"success": False, "message": "Past events cannot be cancelled."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        reg.status = Registration.Status.CANCELLED
        reg.save(update_fields=["status", "updated_at"])
        EventInteraction.objects.create(
            student=request.user,
            event=reg.event,
            interaction_type=EventInteraction.InteractionType.CANCEL,
        )
        return Response(
            {
                "success": True,
                "message": f"Registration cancelled for '{reg.event.title}'.",
            }
        )


class BookmarkViewSet(viewsets.ModelViewSet):
    serializer_class = BookmarkSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return (
            Bookmark.objects.filter(student=self.request.user)
            .select_related("event", "event__category", "event__college", "event__organizer")
            .order_by("-created_at")
        )

    def create(self, request, *args, **kwargs):
        event_id = request.data.get("event")
        if not event_id:
            return Response(
                {"success": False, "message": "Event ID is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            event = Event.objects.get(pk=event_id, status=Event.Status.APPROVED)
        except Event.DoesNotExist:
            return Response(
                {"success": False, "message": "Approved event not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        bookmark, created = Bookmark.objects.get_or_create(student=request.user, event=event)
        if created:
            EventInteraction.objects.create(
                student=request.user,
                event=event,
                interaction_type=EventInteraction.InteractionType.BOOKMARK,
            )
        return Response(
            {
                "success": True,
                "message": "Event saved to bookmarks." if created else "Event is already bookmarked.",
                "bookmark": BookmarkSerializer(bookmark, context={"request": request}).data,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    def destroy(self, request, *args, **kwargs):
        bookmark = self.get_object()
        bookmark.delete()
        return Response({"success": True, "message": "Removed from bookmarks."})
