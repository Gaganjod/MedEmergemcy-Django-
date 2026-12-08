"""JWT helpers and DRF authentication supporting Bearer headers and HttpOnly cookies."""

from datetime import datetime, timedelta, timezone as dt_timezone
import jwt
from django.conf import settings
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed

from .models import User

AUTH_COOKIE_NAME = "med_auth_token"
PORTAL_COOKIE_NAME = "med_portal"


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


def attach_auth_cookies(response, user: User, token: str, portal=None, request=None):
    """Attach HttpOnly session JWT cookie and portal hint cookie for SSR/middleware guards."""
    inferred_portal = "staff" if user.role in {"doctor", "hospital", "admin"} else "patient"
    normalized_portal = portal if portal in {"patient", "staff"} else inferred_portal
    is_secure = (not getattr(settings, "DEBUG", True)) or bool(request and request.is_secure())
    response.set_cookie(
        AUTH_COOKIE_NAME,
        token,
        max_age=7 * 24 * 3600,
        httponly=True,
        secure=is_secure,
        samesite="Lax",
        path="/",
    )
    response.set_cookie(
        PORTAL_COOKIE_NAME,
        normalized_portal,
        max_age=7 * 24 * 3600,
        httponly=False,
        secure=is_secure,
        samesite="Lax",
        path="/",
    )
    response["Cache-Control"] = "no-store"
    return response


def clear_auth_cookies(response, request=None):
    """Remove auth cookies cleanly on logout or invalid session detection."""
    is_secure = (not getattr(settings, "DEBUG", True)) or bool(request and request.is_secure())
    for cookie_name, is_http_only in (
        (AUTH_COOKIE_NAME, True),
        (PORTAL_COOKIE_NAME, False),
    ):
        response.set_cookie(
            cookie_name,
            "",
            max_age=0,
            expires="Thu, 01 Jan 1970 00:00:00 GMT",
            httponly=is_http_only,
            secure=is_secure,
            samesite="Lax",
            path="/",
        )
        response.delete_cookie(cookie_name, path="/", samesite="Lax")
    response["Cache-Control"] = "no-store"
    return response


def _extract_token_from_request(request):
    """Extract Bearer token from Authorization header first, or fallback HttpOnly cookie."""
    auth_header = request.headers.get("Authorization") or request.META.get(
        "HTTP_AUTHORIZATION", ""
    )
    if auth_header.startswith("Bearer "):
        return auth_header.split(" ", 1)[1].strip(), "header"
    cookie_token = (request.COOKIES.get(AUTH_COOKIE_NAME) or "").strip()
    if cookie_token:
        return cookie_token, "cookie"
    return "", None


def _resolve_user_from_jwt_payload(payload):
    """Resolve an active User matching JWT email/userId, with on-demand MongoDB sync fallback."""
    if not payload or "userId" not in payload:
        return None
    email = (payload.get("email") or "").strip().lower()
    raw_id = payload.get("userId")
    user = None

    if email:
        user = User.objects.filter(email=email).first()
    if user is None and raw_id is not None:
        try:
            candidate = User.objects.filter(id=int(raw_id)).first()
            if candidate and (not email or candidate.email.lower() == email):
                user = candidate
        except (ValueError, TypeError):
            user = None

    if user is None:
        from .mongo_sync import sync_user_from_mongo

        user = sync_user_from_mongo(email=email or None, user_id=raw_id)

    if not user or not user.is_active:
        return None
    user._token_portal = payload.get("portal")
    return user


def get_user_from_request(request):
    """Return authenticated User from Authorization header or HttpOnly cookie, or None."""
    token, _ = _extract_token_from_request(request)
    if not token:
        return None
    payload = decode_jwt_token(token)
    return _resolve_user_from_jwt_payload(payload)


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
    """DRF authentication class verifying Bearer JWT tokens and HttpOnly session cookies."""

    def authenticate_header(self, request):
        """Return WWW-Authenticate challenge so DRF emits 401 instead of 403 on bad tokens."""
        return 'Bearer realm="api"'

    def authenticate(self, request):
        token, source = _extract_token_from_request(request)
        if not source:
            return None
        if not token:
            if source == "header":
                raise AuthenticationFailed("Invalid token")
            return None

        payload = decode_jwt_token(token)
        if not payload or "userId" not in payload:
            if source == "header":
                raise AuthenticationFailed("Invalid or expired token")
            return None

        user = _resolve_user_from_jwt_payload(payload)
        if not user:
            if source == "header":
                raise AuthenticationFailed("User not found")
            return None

        return (user, token)
