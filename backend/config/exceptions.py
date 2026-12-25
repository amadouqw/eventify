from rest_framework.exceptions import APIException, AuthenticationFailed, NotAuthenticated
from rest_framework.views import exception_handler


class Conflict(APIException):
    status_code = 409
    default_detail = 'Conflit.'


def first_message(data):
    """Extrait le premier message lisible d'une erreur DRF (dict / liste / texte)."""
    if isinstance(data, dict):
        for value in data.values():
            return first_message(value)
    if isinstance(data, list) and data:
        return first_message(data[0])
    return str(data)


def api_exception_handler(exc, context):
    """Toutes les erreurs de l'API ont la forme {"message": "..."} (attendu par le frontend)."""
    response = exception_handler(exc, context)
    if response is None:
        return None
    if isinstance(exc, AuthenticationFailed) or (
        isinstance(exc, NotAuthenticated) and str(exc.detail) == str(NotAuthenticated.default_detail)
    ):
        message = 'Connexion requise ou session expirée.'
    elif response.status_code == 404:
        message = 'Événement introuvable.'
    else:
        message = first_message(response.data)
    response.data = {'message': message}
    return response