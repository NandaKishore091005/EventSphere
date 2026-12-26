from django.conf import settings
from django.db import models


class Registration(models.Model):
    """Student registration record for an event."""

    class Status(models.TextChoices):
        REGISTERED = "registered", "Registered"
        CANCELLED = "cancelled", "Cancelled"
        ATTENDED = "attended", "Attended"

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="event_registrations",
    )
    event = models.ForeignKey(
        "events.Event",
        on_delete=models.CASCADE,
        related_name="registrations",
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.REGISTERED,
        db_index=True,
    )
    notes = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "registrations"
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["student", "event"],
                name="unique_student_event_registration",
            )
        ]

    def __str__(self):
        return f"{self.student.email} -> {self.event.title} ({self.status})"


class Bookmark(models.Model):
    """Saved/bookmarked events for quick student access and ML signals."""

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bookmarks",
    )
    event = models.ForeignKey(
        "events.Event",
        on_delete=models.CASCADE,
        related_name="bookmarked_by",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "bookmarks"
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["student", "event"],
                name="unique_student_event_bookmark",
            )
        ]

    def __str__(self):
        return f"Bookmark<{self.student.email}, {self.event.title}>"


class EventInteraction(models.Model):
    """Tracks student interactions (view, bookmark, register, share) for AI recommendations."""

    class InteractionType(models.TextChoices):
        VIEW = "view", "Viewed"
        BOOKMARK = "bookmark", "Bookmarked"
        REGISTER = "register", "Registered"
        CANCEL = "cancel", "Cancelled"
        SHARE = "share", "Shared"

    WEIGHT_MAP = {
        InteractionType.VIEW: 1.0,
        InteractionType.SHARE: 2.0,
        InteractionType.BOOKMARK: 3.0,
        InteractionType.REGISTER: 5.0,
        InteractionType.CANCEL: -1.0,
    }

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="event_interactions",
    )
    event = models.ForeignKey(
        "events.Event",
        on_delete=models.CASCADE,
        related_name="interactions",
    )
    interaction_type = models.CharField(
        max_length=20,
        choices=InteractionType.choices,
        db_index=True,
    )
    weight = models.FloatField(default=1.0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "event_interactions"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["student", "interaction_type"]),
            models.Index(fields=["event", "interaction_type"]),
        ]

    def save(self, *args, **kwargs):
        if self.interaction_type in self.WEIGHT_MAP:
            self.weight = self.WEIGHT_MAP[self.interaction_type]
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.student.email} {self.interaction_type} {self.event.title}"
