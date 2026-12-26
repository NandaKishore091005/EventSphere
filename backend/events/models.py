from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone
from django.utils.text import slugify


class EventCategory(models.Model):
    """Categories such as Hackathon, Workshop, Cultural Fest, Sports, etc."""

    name = models.CharField(max_length=80, unique=True)
    slug = models.SlugField(max_length=90, unique=True, blank=True)
    icon = models.CharField(max_length=40, default="Calendar")
    color = models.CharField(max_length=30, default="#4f46e5")
    description = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "event_categories"
        ordering = ["name"]
        verbose_name_plural = "Event Categories"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Event(models.Model):
    """Core college event entity managed by organizers and approved by admins."""

    class Status(models.TextChoices):
        PENDING = "pending", "Pending Approval"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"
        CANCELLED = "cancelled", "Cancelled"

    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=230, unique=True, blank=True)
    short_description = models.CharField(max_length=300, blank=True)
    description = models.TextField()
    category = models.ForeignKey(
        EventCategory,
        on_delete=models.PROTECT,
        related_name="events",
    )
    college = models.ForeignKey(
        "colleges.College",
        on_delete=models.PROTECT,
        related_name="events",
    )
    organizer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="organized_events",
    )
    poster = models.ImageField(upload_to="event_posters/", blank=True, null=True)
    poster_url = models.CharField(max_length=500, blank=True)
    event_date = models.DateTimeField(db_index=True)
    end_date = models.DateTimeField(null=True, blank=True)
    venue = models.CharField(max_length=200)
    city = models.CharField(max_length=100, db_index=True)
    registration_deadline = models.DateTimeField()
    capacity = models.PositiveIntegerField(default=100)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    is_featured = models.BooleanField(default=False, db_index=True)
    tags = models.CharField(
        max_length=400,
        blank=True,
        help_text="Comma-separated keywords used by search and the AI recommender.",
    )
    entry_fee = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    views_count = models.PositiveIntegerField(default=0)
    rejection_reason = models.TextField(blank=True)
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="approved_events",
    )
    approved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "events"
        ordering = ["event_date", "-created_at"]
        indexes = [
            models.Index(fields=["status", "event_date"]),
            models.Index(fields=["category", "status"]),
            models.Index(fields=["city", "status"]),
        ]

    def clean(self):
        if self.end_date and self.event_date and self.end_date < self.event_date:
            raise ValidationError({"end_date": "End date cannot be earlier than event start date."})
        if self.registration_deadline and self.event_date and self.registration_deadline > self.event_date:
            raise ValidationError(
                {"registration_deadline": "Registration deadline must be on or before the event date."}
            )
        if self.capacity < 1:
            raise ValidationError({"capacity": "Capacity must be at least 1 seat."})

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.title)[:200] or "event"
            slug = base
            counter = 1
            while Event.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base}-{counter}"
                counter += 1
            self.slug = slug
        if not self.short_description and self.description:
            self.short_description = self.description[:280].strip()
        super().save(*args, **kwargs)

    @property
    def registered_count(self):
        if hasattr(self, "_registered_count"):
            return self._registered_count
        return self.registrations.filter(status="registered").count()

    @property
    def available_seats(self):
        return max(self.capacity - self.registered_count, 0)

    @property
    def is_registration_open(self):
        return (
            self.status == self.Status.APPROVED
            and self.registration_deadline >= timezone.now()
            and self.available_seats > 0
        )

    def __str__(self):
        return self.title
