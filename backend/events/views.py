from django.db.models import Count, F, Q
from django.utils import timezone
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from colleges.models import College
from registrations.models import Bookmark, EventInteraction, Registration
from users.models import Notification, User
from users.permissions import IsAdminRole, IsEventOwnerOrAdmin, IsOrganizerOrAdmin
from .models import Event, EventCategory
from .serializers import EventCategorySerializer, EventSerializer


def _user_maps(user):
    if not user or not user.is_authenticated:
        return {}, {}
    reg_map = dict(
        Registration.objects.filter(student=user, status=Registration.Status.REGISTERED).values_list("event_id", "id")
    )
    bookmark_map = dict(Bookmark.objects.filter(student=user).values_list("event_id", "id"))
    return reg_map, bookmark_map


class EventCategoryViewSet(viewsets.ModelViewSet):
    serializer_class = EventCategorySerializer
    pagination_class = None

    def get_queryset(self):
        return EventCategory.objects.annotate(
            events_count=Count("events", filter=Q(events__status=Event.Status.APPROVED))
        ).order_by("name")

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [permissions.AllowAny()]
        return [IsAdminRole()]


class EventViewSet(viewsets.ModelViewSet):
    serializer_class = EventSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_permissions(self):
        if self.action in ("list", "retrieve", "home_summary", "cities"):
            return [permissions.AllowAny()]
        if self.action in ("create", "my_events", "organizer_analytics"):
            return [IsOrganizerOrAdmin()]
        if self.action in ("update", "partial_update", "destroy", "cancel", "attendees"):
            return [IsEventOwnerOrAdmin()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        qs = (
            Event.objects.select_related("category", "college", "organizer", "organizer__organizer_profile")
            .annotate(_registered_count=Count("registrations", filter=Q(registrations__status="registered")))
        )
        user = self.request.user

        # Only approved events are publicly visible
        if self.action in ("list", "home_summary", "cities"):
            qs = qs.filter(status=Event.Status.APPROVED)
        elif self.action == "retrieve":
            if user.is_authenticated and (user.role == "admin" or user.is_superuser):
                pass
            elif user.is_authenticated and user.role == "organizer":
                qs = qs.filter(Q(status=Event.Status.APPROVED) | Q(organizer=user))
            else:
                qs = qs.filter(status=Event.Status.APPROVED)
        elif self.action in ("my_events",):
            if user.is_authenticated and (user.role == "admin" or user.is_superuser):
                pass
            elif user.is_authenticated:
                qs = qs.filter(organizer=user)
            else:
                return Event.objects.none()

        # Search & filters (list view)
        if self.action == "list":
            params = self.request.query_params
            search = params.get("search", "").strip()
            if search:
                qs = qs.filter(
                    Q(title__icontains=search)
                    | Q(description__icontains=search)
                    | Q(tags__icontains=search)
                    | Q(college__name__icontains=search)
                    | Q(college__short_name__icontains=search)
                    | Q(category__name__icontains=search)
                    | Q(city__icontains=search)
                )

            category = params.get("category")
            if category:
                if category.isdigit():
                    qs = qs.filter(category_id=int(category))
                else:
                    qs = qs.filter(category__slug=category)

            college = params.get("college")
            if college and college.isdigit():
                qs = qs.filter(college_id=int(college))

            city = params.get("city", "").strip()
            if city:
                qs = qs.filter(city__iexact=city)

            date_from = params.get("date_from")
            if date_from:
                qs = qs.filter(event_date__date__gte=date_from)

            date_to = params.get("date_to")
            if date_to:
                qs = qs.filter(event_date__date__lte=date_to)

            exact_date = params.get("date")
            if exact_date:
                qs = qs.filter(event_date__date=exact_date)

            featured = params.get("featured")
            if featured and featured.lower() == "true":
                qs = qs.filter(is_featured=True)

            upcoming = params.get("upcoming")
            if upcoming and upcoming.lower() == "true":
                qs = qs.filter(event_date__gte=timezone.now())

            sort = params.get("sort", "upcoming")
            if sort == "popular":
                qs = qs.order_by("-_registered_count", "-views_count", "event_date")
            elif sort == "newest":
                qs = qs.order_by("-created_at")
            elif sort == "deadline":
                qs = qs.order_by("registration_deadline")
            else:
                qs = qs.order_by("event_date")

        return qs

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        reg_map, bookmark_map = _user_maps(self.request.user)
        ctx["reg_map"] = reg_map
        ctx["bookmark_map"] = bookmark_map
        return ctx

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        Event.objects.filter(pk=instance.pk).update(views_count=F("views_count") + 1)
        instance.views_count += 1
        if request.user.is_authenticated and request.user.role == User.Role.STUDENT:
            EventInteraction.objects.create(
                student=request.user,
                event=instance,
                interaction_type=EventInteraction.InteractionType.VIEW,
            )
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    def perform_create(self, serializer):
        # Organizers create pending events requiring admin approval; admins can publish directly
        is_admin = self.request.user.role == "admin" or self.request.user.is_superuser
        poster_url = serializer.validated_data.get("poster_url", "")
        if not poster_url and not serializer.validated_data.get("poster"):
            poster_url = "/posters/default-event.svg"
        event = serializer.save(
            organizer=self.request.user,
            status=Event.Status.APPROVED if is_admin else Event.Status.PENDING,
            poster_url=poster_url,
            approved_by=self.request.user if is_admin else None,
            approved_at=timezone.now() if is_admin else None,
        )
        if not is_admin:
            admins = User.objects.filter(role=User.Role.ADMIN)
            for adm in admins:
                Notification.objects.create(
                    user=adm,
                    title="New Event Pending Approval",
                    message=f"'{event.title}' submitted by {self.request.user.full_name} needs review.",
                    notification_type=Notification.NotificationType.INFO,
                    link="/admin-dashboard",
                )

    def perform_update(self, serializer):
        event = serializer.save()
        # Keep rejected events re-submittable when organizer updates details
        if self.request.user.role == User.Role.ORGANIZER and event.status == Event.Status.REJECTED:
            event.status = Event.Status.PENDING
            event.rejection_reason = ""
            event.save(update_fields=["status", "rejection_reason"])

    @action(detail=False, methods=["get"], url_path="home")
    def home_summary(self, request):
        now = timezone.now()
        base = (
            Event.objects.filter(status=Event.Status.APPROVED)
            .select_related("category", "college", "organizer", "organizer__organizer_profile")
            .annotate(_registered_count=Count("registrations", filter=Q(registrations__status="registered")))
        )
        ctx = self.get_serializer_context()
        featured = base.filter(is_featured=True).order_by("event_date")[:6]
        trending = base.order_by("-_registered_count", "-views_count")[:6]
        upcoming = base.filter(event_date__gte=now).order_by("event_date")[:6]
        categories = EventCategory.objects.annotate(
            events_count=Count("events", filter=Q(events__status=Event.Status.APPROVED))
        ).order_by("-events_count", "name")[:8]

        stats = {
            "total_events": base.count(),
            "total_colleges": College.objects.count(),
            "total_students": User.objects.filter(role=User.Role.STUDENT).count(),
            "total_registrations": Registration.objects.filter(status=Registration.Status.REGISTERED).count(),
        }
        return Response(
            {
                "success": True,
                "stats": stats,
                "featured": EventSerializer(featured, many=True, context=ctx).data,
                "trending": EventSerializer(trending, many=True, context=ctx).data,
                "upcoming": EventSerializer(upcoming, many=True, context=ctx).data,
                "categories": EventCategorySerializer(categories, many=True).data,
            }
        )

    @action(detail=False, methods=["get"], url_path="cities")
    def cities(self, request):
        city_list = (
            Event.objects.filter(status=Event.Status.APPROVED)
            .values_list("city", flat=True)
            .distinct()
            .order_by("city")
        )
        return Response({"success": True, "cities": list(city_list)})

    @action(detail=False, methods=["get"], url_path="my-events")
    def my_events(self, request):
        qs = self.get_queryset().order_by("-created_at")
        serializer = self.get_serializer(qs, many=True)
        return Response({"success": True, "results": serializer.data})

    @action(detail=True, methods=["post"], url_path="cancel")
    def cancel(self, request, pk=None):
        event = self.get_object()
        event.status = Event.Status.CANCELLED
        event.save(update_fields=["status", "updated_at"])
        return Response(
            {
                "success": True,
                "message": f"Event '{event.title}' has been cancelled.",
                "event": self.get_serializer(event).data,
            }
        )

    @action(detail=True, methods=["get"], url_path="attendees")
    def attendees(self, request, pk=None):
        event = self.get_object()
        regs = (
            Registration.objects.filter(event=event)
            .select_related("student", "student__student_profile", "student__student_profile__college")
            .order_by("-created_at")
        )
        data = [
            {
                "id": r.id,
                "student_id": r.student.id,
                "full_name": r.student.full_name,
                "email": r.student.email,
                "phone": r.student.phone,
                "college": (
                    r.student.student_profile.college.short_name
                    if hasattr(r.student, "student_profile") and r.student.student_profile.college
                    else ""
                ),
                "department": (
                    r.student.student_profile.department if hasattr(r.student, "student_profile") else ""
                ),
                "year_of_study": (
                    r.student.student_profile.year_of_study if hasattr(r.student, "student_profile") else None
                ),
                "status": r.status,
                "registered_at": r.created_at,
            }
            for r in regs
        ]
        return Response({"success": True, "event_title": event.title, "total": len(data), "results": data})

    @action(detail=False, methods=["get"], url_path="organizer-analytics")
    def organizer_analytics(self, request):
        user = request.user
        base = Event.objects.filter(organizer=user) if user.role != "admin" else Event.objects.all()
        annotated = base.annotate(
            reg_count=Count("registrations", filter=Q(registrations__status="registered")),
            bm_count=Count("bookmarked_by"),
        ).order_by("-reg_count")
        total_regs = sum(e.reg_count for e in annotated)
        total_views = sum(e.views_count for e in annotated)
        total_capacity = sum(e.capacity for e in annotated) or 1
        chart_data = [
            {
                "name": e.title[:22] + ("..." if len(e.title) > 22 else ""),
                "registrations": e.reg_count,
                "capacity": e.capacity,
                "views": e.views_count,
                "bookmarks": e.bm_count,
            }
            for e in annotated[:8]
        ]
        return Response(
            {
                "success": True,
                "summary": {
                    "total_events": annotated.count(),
                    "approved_events": base.filter(status=Event.Status.APPROVED).count(),
                    "pending_events": base.filter(status=Event.Status.PENDING).count(),
                    "cancelled_events": base.filter(status=Event.Status.CANCELLED).count(),
                    "total_registrations": total_regs,
                    "total_views": total_views,
                    "fill_rate": round((total_regs / total_capacity) * 100, 1),
                },
                "chart_data": chart_data,
            }
        )


# ---- ADMIN API VIEWS ----

class AdminDashboardView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        by_category = list(
            EventCategory.objects.annotate(
                events=Count("events", filter=Q(events__status=Event.Status.APPROVED)),
                registrations=Count(
                    "events__registrations",
                    filter=Q(events__registrations__status="registered"),
                ),
            )
            .values("name", "color", "events", "registrations")
            .order_by("-registrations")
        )
        by_status = [
            {"name": label, "value": Event.objects.filter(status=key).count()}
            for key, label in Event.Status.choices
        ]
        by_city = list(
            Event.objects.filter(status=Event.Status.APPROVED)
            .values("city")
            .annotate(count=Count("id"))
            .order_by("-count")[:8]
        )
        return Response(
            {
                "success": True,
                "stats": {
                    "total_students": User.objects.filter(role=User.Role.STUDENT).count(),
                    "total_organizers": User.objects.filter(role=User.Role.ORGANIZER).count(),
                    "total_events": Event.objects.count(),
                    "approved_events": Event.objects.filter(status=Event.Status.APPROVED).count(),
                    "pending_events": Event.objects.filter(status=Event.Status.PENDING).count(),
                    "rejected_events": Event.objects.filter(status=Event.Status.REJECTED).count(),
                    "total_registrations": Registration.objects.filter(status=Registration.Status.REGISTERED).count(),
                    "total_colleges": College.objects.count(),
                },
                "charts": {
                    "by_category": by_category,
                    "by_status": by_status,
                    "by_city": by_city,
                },
            }
        )


class AdminPendingEventsView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        events = (
            Event.objects.filter(status=Event.Status.PENDING)
            .select_related("category", "college", "organizer")
            .annotate(_registered_count=Count("registrations", filter=Q(registrations__status="registered")))
            .order_by("-created_at")
        )
        return Response({"success": True, "results": EventSerializer(events, many=True, context={"request": request}).data})


class AdminAllEventsView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        events = (
            Event.objects.all()
            .select_related("category", "college", "organizer")
            .annotate(_registered_count=Count("registrations", filter=Q(registrations__status="registered")))
            .order_by("-created_at")
        )
        status_filter = request.query_params.get("status")
        if status_filter:
            events = events.filter(status=status_filter)
        return Response({"success": True, "results": EventSerializer(events, many=True, context={"request": request}).data})


class AdminApproveEventView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request, pk):
        event = generics.get_object_or_404(Event, pk=pk)
        event.status = Event.Status.APPROVED
        event.rejection_reason = ""
        event.approved_by = request.user
        event.approved_at = timezone.now()
        if "is_featured" in request.data:
            event.is_featured = bool(request.data.get("is_featured"))
        event.save()

        Notification.objects.create(
            user=event.organizer,
            title="Event Approved!",
            message=f"Your event '{event.title}' has been approved and is now live for students.",
            notification_type=Notification.NotificationType.EVENT_APPROVED,
            link=f"/events/{event.id}",
        )
        return Response(
            {
                "success": True,
                "message": f"Event '{event.title}' approved successfully.",
                "event": EventSerializer(event, context={"request": request}).data,
            }
        )


class AdminRejectEventView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request, pk):
        event = generics.get_object_or_404(Event, pk=pk)
        reason = request.data.get("reason", "Event did not meet publishing guidelines.").strip()
        event.status = Event.Status.REJECTED
        event.rejection_reason = reason
        event.save(update_fields=["status", "rejection_reason", "updated_at"])

        Notification.objects.create(
            user=event.organizer,
            title="Event Needs Revision",
            message=f"'{event.title}' was rejected: {reason}",
            notification_type=Notification.NotificationType.EVENT_REJECTED,
            link="/organizer-dashboard",
        )
        return Response(
            {
                "success": True,
                "message": f"Event '{event.title}' rejected.",
                "event": EventSerializer(event, context={"request": request}).data,
            }
        )


class AdminUsersListView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        role = request.query_params.get("role")
        users = User.objects.all().order_by("-created_at")
        if role:
            users = users.filter(role=role)
        data = [
            {
                "id": u.id,
                "email": u.email,
                "full_name": u.full_name,
                "role": u.role,
                "phone": u.phone,
                "is_active": u.is_active,
                "created_at": u.created_at,
            }
            for u in users
        ]
        return Response({"success": True, "results": data})


class AdminToggleUserView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request, pk):
        user = generics.get_object_or_404(User, pk=pk)
        if user.id == request.user.id:
            return Response(
                {"success": False, "message": "You cannot deactivate your own admin account."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user.is_active = not user.is_active
        user.save(update_fields=["is_active"])
        return Response(
            {
                "success": True,
                "message": f"User {'activated' if user.is_active else 'deactivated'}.",
                "is_active": user.is_active,
            }
        )
