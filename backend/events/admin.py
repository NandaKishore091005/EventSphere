from django.contrib import admin
from .models import EventCategory, Event


@admin.register(EventCategory)
class EventCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "icon", "color", "created_at")
    search_fields = ("name",)


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "college", "city", "event_date", "status", "capacity", "is_featured")
    list_filter = ("status", "category", "city", "is_featured")
    search_fields = ("title", "description", "tags", "venue")
    date_hierarchy = "event_date"
