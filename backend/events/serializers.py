from rest_framework import serializers

from .models import Event


class RegisterSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150, error_messages={'required': 'Le nom est obligatoire.', 'blank': 'Le nom est obligatoire.'})
    email = serializers.EmailField(error_messages={'required': "L'email est obligatoire.", 'invalid': 'Email invalide.'})
    password = serializers.CharField(
        min_length=6, write_only=True,
        error_messages={'min_length': 'Le mot de passe doit contenir au moins 6 caractères.', 'required': 'Le mot de passe est obligatoire.'},
    )
    role = serializers.ChoiceField(choices=['participant', 'organizer'], required=False, default='participant')


def public_user(u):
    return {'id': u.id, 'name': u.name, 'email': u.email, 'role': u.role}


class EventSerializer(serializers.ModelSerializer):
    """Noms de champs en camelCase, comme attendu par le frontend React."""
    isPublic = serializers.BooleanField(source='is_public', required=False)
    organizerId = serializers.IntegerField(source='organizer_id', read_only=True)
    organizerName = serializers.CharField(source='organizer.name', read_only=True)
    registrations = serializers.IntegerField(source='registrations_count', read_only=True)

    class Meta:
        model = Event
        fields = ['id', 'title', 'description', 'location', 'date', 'image', 'category', 'capacity',
                  'isPublic', 'views', 'organizerId', 'organizerName', 'registrations']
        read_only_fields = ['id', 'views']