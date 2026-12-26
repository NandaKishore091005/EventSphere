from django.db import models


class College(models.Model):
    """Partner college or university hosting events on EventSphere."""

    name = models.CharField(max_length=200, unique=True)
    short_name = models.CharField(max_length=50, blank=True)
    city = models.CharField(max_length=100, db_index=True)
    state = models.CharField(max_length=100, blank=True)
    website = models.URLField(blank=True)
    description = models.TextField(blank=True)
    logo_url = models.URLField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "colleges"
        ordering = ["name"]
        indexes = [
            models.Index(fields=["city"]),
            models.Index(fields=["name"]),
        ]

    def __str__(self):
        return self.short_name or self.name
