from django.urls import path
from .views import (
    AdminAllEventsView,
    AdminApproveEventView,
    AdminDashboardView,
    AdminPendingEventsView,
    AdminRejectEventView,
    AdminToggleUserView,
    AdminUsersListView,
)

urlpatterns = [
    path("dashboard/", AdminDashboardView.as_view(), name="admin-dashboard"),
    path("pending-events/", AdminPendingEventsView.as_view(), name="admin-pending-events"),
    path("events/", AdminAllEventsView.as_view(), name="admin-all-events"),
    path("events/<int:pk>/approve/", AdminApproveEventView.as_view(), name="admin-approve-event"),
    path("events/<int:pk>/reject/", AdminRejectEventView.as_view(), name="admin-reject-event"),
    path("users/", AdminUsersListView.as_view(), name="admin-users"),
    path("users/<int:pk>/toggle/", AdminToggleUserView.as_view(), name="admin-toggle-user"),
]
