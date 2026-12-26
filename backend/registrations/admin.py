from django.contrib import admin
from .models import Registration, Bookmark, EventInteraction


@admin.register(Registration)
class RegistrationAdmin(admin.ModelAdmin):
    list_display = ("student", "event", "status", "created_at")
    list_filter = ("status",)
    search_fields = ("student__email", "event__title")


@admin.register(Bookmark)
class BookmarkAdmin(admin.ModelAdmin):
    list_display = ("student", "event", "created_at")
    search_fields = ("student__email", "event__title")


@admin.register(EventInteraction)
class EventInteractionAdmin(admin.ModelAdmin):
    list_display = ("student", "event", "interaction_type", "weight", "created_at")
    list_filter = ("interaction_type",)
    search_fields = ("student__email", "event__title")
