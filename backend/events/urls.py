from django.urls import path

from . import views

urlpatterns = [
    # Authentification
    path('auth/register', views.auth_register),
    path('auth/login', views.auth_login),
    path('auth/me', views.auth_me),
    # Événements
    path('events', views.EventListCreate.as_view()),
    path('events/mine', views.my_events),
    path('events/mine/<int:pk>', views.my_event_detail),
    path('events/registered/me', views.my_registrations),
    path('events/<int:pk>', views.EventDetail.as_view()),
    path('events/<int:pk>/participants', views.participants),
    path('events/<int:pk>/registered', views.is_registered),
    path('events/<int:pk>/register', views.register),
]