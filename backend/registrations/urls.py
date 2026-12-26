from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import BookmarkViewSet, RegistrationViewSet

reg_router = DefaultRouter()
reg_router.register("", RegistrationViewSet, basename="registration")

bm_router = DefaultRouter()
bm_router.register("", BookmarkViewSet, basename="bookmark")

urlpatterns = [
    path("registrations/", include(reg_router.urls)),
    path("bookmarks/", include(bm_router.urls)),
]
