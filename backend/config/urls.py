"""EventSphere root URL configuration."""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from django.http import JsonResponse


def api_health(request):
    return JsonResponse({"status": "ok", "service": "EventSphere API", "version": "1.0.0"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", api_health, name="api-health"),
    path("api/auth/", include("users.urls")),
    path("api/colleges/", include("colleges.urls")),
    path("api/events/", include("events.urls")),
    path("api/", include("registrations.urls")),
    path("api/recommendations/", include("recommendations.urls")),
    path("api/admin/", include("events.admin_urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
