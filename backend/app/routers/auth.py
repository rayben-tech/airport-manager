from fastapi import APIRouter, HTTPException, Request, Response, status
from sqlalchemy import select

from ..config import get_settings
from ..deps import CurrentUser, DbSession, Now
from ..models import Passenger, User
from ..rate_limit import enforce_auth_limit
from ..schemas import LoginIn, PasswordChangeIn, RegisterIn, TokenOut, UserOut
from ..security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["Authentification"])


def _token_for(user: User, response: Response) -> TokenOut:
    # Creates the login token for a user
    token, expires_in = create_access_token(user.id, user.user_role)
    settings = get_settings()
    response.set_cookie(
        key=settings.session_cookie_name,
        value=token,
        max_age=expires_in,
        httponly=True,
        secure=settings.session_cookie_secure,
        samesite=settings.session_cookie_samesite,
        path="/api",
    )
    return TokenOut(expires_in=expires_in, user=UserOut.model_validate(user))


def _check_origin(request: Request) -> None:
    # Checks the request comes from our website
    origin = request.headers.get("origin")
    if origin is not None and origin.rstrip("/") not in get_settings().cors_origins:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Origine de la requête refusée.")


@router.post("/login", response_model=TokenOut, summary="Connexion (email + mot de passe)")
def login(payload: LoginIn, request: Request, response: Response, db: DbSession) -> TokenOut:
    # Logs in: checks email and password, returns a token
    _check_origin(request)
    enforce_auth_limit(request, action="login-ip", limit=30, seconds=60)
    enforce_auth_limit(request, action="login-account", limit=10, seconds=900, identity=payload.email.strip().lower())
    user = db.scalar(select(User).where(User.email == payload.email.strip().lower()))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Email ou mot de passe incorrect.")
    return _token_for(user, response)


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED, summary="Créer un compte passager")
def register(payload: RegisterIn, request: Request, response: Response, db: DbSession, now: Now) -> TokenOut:
    # Creates a new account
    _check_origin(request)
    enforce_auth_limit(request, action="register-ip-minute", limit=5, seconds=60)
    enforce_auth_limit(request, action="register-ip-hour", limit=20, seconds=3600)
    if db.scalar(select(User.id).where(User.email == payload.email)) is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Un compte existe déjà avec cet email.")
    user = User(email=payload.email, password_hash=hash_password(payload.password), first_name=payload.first_name.strip(),
                last_name=payload.last_name.strip(), user_role="passenger", created_at=now.replace(microsecond=0))
    db.add(user)
    db.flush()
    db.add(Passenger(user_id=user.id, phone=payload.phone, nationality=payload.nationality, loyalty_tier="standard"))
    db.commit()
    return _token_for(user, response)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT, summary="Fermer la session")
def logout(request: Request, response: Response) -> None:
    # Logs the user out
    _check_origin(request)
    settings = get_settings()
    response.delete_cookie(key=settings.session_cookie_name, path="/api", secure=settings.session_cookie_secure,
                           httponly=True, samesite=settings.session_cookie_samesite)


@router.get("/me", response_model=UserOut, summary="Utilisateur connecté")
def me(user: CurrentUser) -> User:
    # Returns the logged-in user
    return user


@router.post("/change-password", status_code=status.HTTP_204_NO_CONTENT, summary="Changer son mot de passe")
def change_password(payload: PasswordChangeIn, db: DbSession, user: CurrentUser) -> None:
    # Changes the user's password
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Le mot de passe actuel est incorrect.")
    user.password_hash = hash_password(payload.new_password)
    db.commit()
