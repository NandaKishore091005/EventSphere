from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    ForgotPasswordView,
    InterestListView,
    LoginView,
    LogoutView,
    NotificationListView,
    ProfileView,
    RegisterView,
    ResetPasswordConfirmView,
)

urlpatterns = [
    path("register/", RegisterView.as_view(), name="auth-register"),
    path("login/", LoginView.as_view(), name="auth-login"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
    path("refresh/", TokenRefreshView.as_view(), name="auth-refresh"),
    path("profile/", ProfileView.as_view(), name="auth-profile"),
    path("forgot-password/", ForgotPasswordView.as_view(), name="auth-forgot-password"),
    path("reset-password/", ResetPasswordConfirmView.as_view(), name="auth-reset-password"),
    path("interests/", InterestListView.as_view(), name="interests-list"),
    path("notifications/", NotificationListView.as_view(), name="notifications-list"),
]
