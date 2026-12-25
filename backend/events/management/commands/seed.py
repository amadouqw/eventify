from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from events.models import Event, Registration, User


class Command(BaseCommand):
    help = 'Crée les comptes et événements de démonstration'

    def handle(self, *args, **options):
        Registration.objects.all().delete()
        Event.objects.all().delete()
        User.objects.filter(email__endswith='@eventify.test').delete()

        orga = User.objects.create_user('orga@eventify.test', 'Awa Diop', 'password', role='organizer')
        User.objects.create_user('participant@eventify.test', 'Moussa Ba', 'password', role='participant')

        def at(days, hour=19):
            return (timezone.now() + timedelta(days=days)).replace(hour=hour, minute=0, second=0, microsecond=0)

        Event.objects.bulk_create([
            Event(title='Dakar Tech Summit', category='Conférence', location='Dakar', date=at(6), organizer=orga,
                  description='Une journée de conférences sur le développement web, le cloud et l’IA.'),
            Event(title='Soirée jazz au bord de l’eau', category='Concert', location='Saint-Louis', date=at(12), organizer=orga,
                  description='Trois groupes locaux et une scène ouverte.'),
            Event(title='Atelier poterie pour débutants', category='Atelier', location='Thiès', date=at(3), organizer=orga,
                  description='Modelez votre premier bol avec une céramiste. Matériel fourni.'),
            Event(title='Anniversaire privé de Fatou', category='Soirée', location='Dakar', date=at(20), organizer=orga,
                  description='Sur invitation uniquement.', is_public=False),
        ])
        self.stdout.write(self.style.SUCCESS(
            'Démo créée : orga@eventify.test / participant@eventify.test (mot de passe : password)'))