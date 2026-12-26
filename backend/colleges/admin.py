from django.contrib import admin
from .models import College


@admin.register(College)
class CollegeAdmin(admin.ModelAdmin):
    list_display = ("name", "short_name", "city", "state", "created_at")
    search_fields = ("name", "short_name", "city")
    list_filter = ("city", "state")
