from rest_framework.permissions import BasePermission


class IsOrganizer(BasePermission):
    message = 'Action réservée aux organisateurs.'

    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.role == 'organizer')


class IsParticipant(BasePermission):
    message = 'Action réservée aux participants.'

    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.role == 'participant')