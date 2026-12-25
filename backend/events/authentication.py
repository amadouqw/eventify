from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework.exceptions import AuthenticationFailed


class OptionalJWTAuthentication(JWTAuthentication):
    """Un token invalide ou expiré est ignoré (visiteur) au lieu de bloquer les pages publiques.
    Les routes protégées répondent quand même 401 grâce à leurs permissions."""

    def authenticate(self, request):
        try:
            return super().authenticate(request)
        except AuthenticationFailed:
            return None