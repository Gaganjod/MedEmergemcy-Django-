"""JWT helpers and DRF authentication compatible with existing frontend Bearer tokens."""

from datetime import datetime, timedelta, timezone as dt_timezone
import jwt
from django.conf import settings
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed

from .models import User


def create_jwt_token(user: User, portal=None) -> str:
    """Issue a signed HS256 JWT containing userId, email, role, and optional portal scope."""
    now = datetime.now(dt_timezone.utc)
    normalized_portal = portal if portal in {"patient", "staff"} else None
    effective_role = "patient" if normalized_portal == "patient" else user.role
    payload = {
        "userId": str(user.id),
        "email": user.email,
        "role": effective_role,
        "iat": now,
        "exp": now + timedelta(days=7),
    }
    if normalized_portal:
        payload["portal"] = normalized_portal
    token = jwt.encode(payload, settings.JWT_SECRET, algorithm="HS256")
    return token if isinstance(token, str) else token.decode("utf-8")


def decode_jwt_token(token: str):
    """Decode and validate an incoming HS256 JWT token."""
    try:
        return jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        return None


def get_user_from_request(request):
    """Return authenticated User from Authorization header, or None."""
    auth_header = request.headers.get("Authorization") or request.META.get(
        "HTTP_AUTHORIZATION", ""
    )
    if not auth_header.startswith("Bearer "):
        return None
    token = auth_header.split(" ", 1)[1].strip()
    if not token:
        return None
    payload = decode_jwt_token(token)
    if not payload or "userId" not in payload:
        return None
    try:
        user = User.objects.get(id=int(payload["userId"]), is_active=True)
        user._token_portal = payload.get("portal")
        return user
    except (User.DoesNotExist, ValueError, TypeError):
        return None


def create_emergency_access_token(emergency_id: int) -> str:
    """Issue a scoped 24h HS256 token allowing a guest SOS creator to cancel/update their SOS."""
    now = datetime.now(dt_timezone.utc)
    payload = {
        "emergencyId": int(emergency_id),
        "scope": "guest_sos",
        "iat": now,
        "exp": now + timedelta(hours=24),
    }
    token = jwt.encode(payload, settings.JWT_SECRET, algorithm="HS256")
    return token if isinstance(token, str) else token.decode("utf-8")


def verify_emergency_access_token(token: str, emergency_id: int) -> bool:
    """Validate a guest SOS capability token against the target emergency ID."""
    if not token:
        return False
    payload = decode_jwt_token(token.strip())
    if not payload or payload.get("scope") != "guest_sos":
        return False
    try:
        return int(payload.get("emergencyId")) == int(emergency_id)
    except (TypeError, ValueError):
        return False


class JWTAuthentication(BaseAuthentication):
    """DRF authentication class verifying Bearer JWT tokens."""

    def authenticate_header(self, request):
        """Return WWW-Authenticate challenge so DRF emits 401 instead of 403 on bad tokens."""
        return 'Bearer realm="api"'

    def authenticate(self, request):
        auth_header = request.headers.get("Authorization") or request.META.get(
            "HTTP_AUTHORIZATION", ""
        )
        if not auth_header.startswith("Bearer "):
            return None

        token = auth_header.split(" ", 1)[1].strip()
        if not token:
            raise AuthenticationFailed("Invalid token")

        payload = decode_jwt_token(token)
        if not payload or "userId" not in payload:
            raise AuthenticationFailed("Invalid or expired token")

        try:
            user = User.objects.get(id=int(payload["userId"]), is_active=True)
        except (User.DoesNotExist, ValueError, TypeError) as exc:
            raise AuthenticationFailed("User not found") from exc

        user._token_portal = payload.get("portal")
        return (user, token)
