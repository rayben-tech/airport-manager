"""Shared FastAPI dependencies: database session, current user, roles, clock."""

from datetime import datetime
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .config import get_settings
from .db import get_db
from .models import User
from .security import decode_access_token

bearer = HTTPBearer(auto_error=False, description="Jeton JWT obtenu avec POST /api/auth/login")

DbSession = Annotated[Session, Depends(get_db)]


def get_now() -> datetime:
    # Gives the current time
    return get_settings().now()


Now = Annotated[datetime, Depends(get_now)]


def require_user(request: Request, db: DbSession,
                 credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]) -> User:
    # Gets the logged-in user from the JWT token (401 if none)
    settings = get_settings()
    cookie_token = request.cookies.get(settings.session_cookie_name)
    bearer_token = credentials.credentials if credentials is not None and credentials.scheme.lower() == "bearer" else None
    token = bearer_token or cookie_token
    if token is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Authentification requise.", headers={"WWW-Authenticate": "Bearer"})
    if cookie_token and not bearer_token and request.method.upper() not in {"GET", "HEAD", "OPTIONS"}:
        origin = request.headers.get("origin", "").rstrip("/")
        if origin not in settings.cors_origins:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Origine de la requête refusée.")
    try:
        user_id = decode_access_token(token)
    except (jwt.InvalidTokenError, ValueError):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Session expirée ou jeton invalide. Reconnectez-vous.",
                            headers={"WWW-Authenticate": "Bearer"}) from None
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Utilisateur introuvable. Reconnectez-vous.", headers={"WWW-Authenticate": "Bearer"})
    return user


CurrentUser = Annotated[User, Depends(require_user)]


def require_admin(user: CurrentUser) -> User:
    # Only lets admins in (403 otherwise)
    if user.user_role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Accès réservé aux administrateurs.")
    return user


AdminUser = Annotated[User, Depends(require_admin)]
