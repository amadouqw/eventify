from datetime import date as date_cls

from django.db import IntegrityError, transaction
from django.db.models import Count, F
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import NotAuthenticated, PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import AccessToken

from config.exceptions import Conflict

from .models import Event, Registration, User
from .permissions import IsOrganizer, IsParticipant
from .serializers import EventSerializer, RegisterSerializer, public_user


# ============================ Authentification ============================

def session(user, status=200):
    return Response({'user': public_user(user), 'token': str(AccessToken.for_user(user))}, status=status)


@api_view(['POST'])
def auth_register(request):
    s = RegisterSerializer(data=request.data)
    s.is_valid(raise_exception=True)
    d = s.validated_data
    if User.objects.filter(email__iexact=d['email']).exists():
        raise Conflict('Cet email est déjà utilisé.')
    user = User.objects.create_user(d['email'], d['name'], d['password'], role=d['role'])
    return session(user, 201)


@api_view(['POST'])
def auth_login(request):
    email = str(request.data.get('email', '')).strip()
    password = str(request.data.get('password', ''))
    user = User.objects.filter(email__iexact=email).first()
    if not user or not user.is_active or not user.check_password(password):
        return Response({'message': 'Email ou mot de passe incorrect.'}, status=401)
    return session(user)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def auth_me(request):
    return Response({'user': public_user(request.user)})


# ============================ Événements ============================

def event_qs():
    """Événements avec leur organisateur et le nombre d'inscrits."""
    return Event.objects.select_related('organizer').annotate(registrations_count=Count('registrations'))


def get_event(pk):
    return get_object_or_404(event_qs(), pk=pk)


def owned_event(request, pk):
    e = get_event(pk)
    if e.organizer_id != request.user.id:
        raise PermissionDenied('Cet événement ne vous appartient pas.')
    return e


def serialize(qs_or_obj, many=False):
    return EventSerializer(qs_or_obj, many=many).data


class EventListCreate(APIView):
    def get_permissions(self):
        return [IsOrganizer()] if self.request.method == 'POST' else []

    def get(self, request):
        """Catalogue public + filtres lieu / date / catégorie."""
        qs = event_qs().filter(is_public=True)
        p = request.query_params
        if p.get('location'):
            qs = qs.filter(location__icontains=p['location'])
        if p.get('category'):
            qs = qs.filter(category=p['category'])
        if p.get('date'):
            try:
                qs = qs.filter(date__date=date_cls.fromisoformat(p['date']))
            except ValueError:
                raise ValidationError('Date invalide.')
        return Response(serialize(qs, many=True))

    def post(self, request):
        s = EventSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        e = s.save(organizer=request.user)
        return Response(serialize(get_event(e.pk)), status=201)


class EventDetail(APIView):
    def get_permissions(self):
        return [] if self.request.method == 'GET' else [IsOrganizer()]

    def get(self, request, pk):
        e = get_event(pk)
        if not e.is_public and not request.user.is_authenticated:
            raise NotAuthenticated('Cet événement est privé. Connectez-vous pour y accéder.')
        if e.organizer_id != request.user.id:  # compteur de vues du dashboard
            Event.objects.filter(pk=e.pk).update(views=F('views') + 1)
            e.views += 1
        return Response(serialize(e))

    def put(self, request, pk):
        e = owned_event(request, pk)
        s = EventSerializer(e, data=request.data, partial=True)
        s.is_valid(raise_exception=True)
        s.save()
        return Response(serialize(get_event(pk)))

    def delete(self, request, pk):
        owned_event(request, pk).delete()
        return Response(status=204)


@api_view(['GET'])
@permission_classes([IsOrganizer])
def my_events(request):
    return Response(serialize(event_qs().filter(organizer=request.user), many=True))


@api_view(['GET'])
@permission_classes([IsOrganizer])
def my_event_detail(request, pk):
    return Response(serialize(owned_event(request, pk)))


@api_view(['GET'])
@permission_classes([IsOrganizer])
def participants(request, pk):
    e = owned_event(request, pk)
    regs = Registration.objects.filter(event=e).select_related('user').order_by('created_at')
    return Response([{'id': r.id, 'name': r.user.name, 'email': r.user.email, 'createdAt': r.created_at} for r in regs])


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_registrations(request):
    ids = Registration.objects.filter(user=request.user).values_list('event_id', flat=True)
    return Response(serialize(event_qs().filter(id__in=ids), many=True))


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def is_registered(request, pk):
    return Response({'registered': Registration.objects.filter(event_id=pk, user=request.user).exists()})


@api_view(['POST', 'DELETE'])
def register(request, pk):
    if not request.user.is_authenticated:
        raise NotAuthenticated()
    if request.method == 'DELETE':
        Registration.objects.filter(event_id=pk, user=request.user).delete()
        return Response(status=204)

    if request.user.role != 'participant':
        raise PermissionDenied(IsParticipant.message)
    e = get_event(pk)
    if e.registrations_count >= e.capacity:
        raise Conflict('Cet événement est complet.')
    try:
        with transaction.atomic():
            Registration.objects.create(event=e, user=request.user)
    except IntegrityError:
        raise Conflict('Vous êtes déjà inscrit.')
    return Response({'registered': True}, status=201)