"""Settings from environment variables (and backend/.env when running locally)."""

import os
from dataclasses import dataclass
from datetime import datetime
from functools import lru_cache
from pathlib import Path
from urllib.parse import urlsplit

from dotenv import load_dotenv

# Local development: backend/.env. Real environment variables (Railway) always win.
load_dotenv(Path(__file__).resolve().parent.parent / ".env", override=False)


class ConfigError(RuntimeError):
    pass


def normalize_database_url(url: str) -> str:
    # Fixes the database URL so it uses PyMySQL
    """Accept mysql://, mysql+pymysql://, mysql+<other driver>:// (Railway gives mysql://) and use PyMySQL."""
    url = url.strip()
    if url.startswith("mysql+pymysql://"):
        normalized = url
    elif url.startswith("mysql://"):
        normalized = "mysql+pymysql://" + url[len("mysql://"):]
    elif url.startswith("mysql+") and "://" in url:
        normalized = "mysql+pymysql://" + url.split("://", 1)[1]
    else:
        raise ConfigError("DATABASE_URL doit commencer par mysql:// ou mysql+pymysql:// (exemple : mysql://user:password@host:3306/airport_manager)")
    if "charset=" not in normalized:
        normalized += ("&" if "?" in normalized else "?") + "charset=utf8mb4"
    return normalized


@dataclass(frozen=True)
class Settings:
    database_url: str
    jwt_secret: str
    cors_origins: list[str]
    app_env: str = "development"
    jwt_algorithm: str = "HS256"
    jwt_expire_hours: int = 2
    session_cookie_name: str = "airport_manager_session"
    session_cookie_secure: bool = False
    session_cookie_samesite: str = "lax"
    fixed_now: datetime | None = None  # APP_NOW: freeze "now" for the demo data (2026-11-18)

    def now(self) -> datetime:
        # Returns the current time (or a fixed time for the demo)
        """Current local time (naive, like the DATETIME columns), or APP_NOW when set."""
        return self.fixed_now or datetime.now()


def _required(name: str, hint: str) -> str:
    # Reads a required setting, error if it is missing
    value = os.getenv(name, "").strip()
    if not value:
        raise ConfigError(f"Variable d'environnement {name} manquante : {hint} (voir backend/.env.example).")
    return value


@lru_cache
def get_settings() -> Settings:
    # Loads all the app settings from the .env file
    hosted_runtime = bool(os.getenv("RAILWAY_ENVIRONMENT_ID") or os.getenv("RAILWAY_PROJECT_ID") or os.getenv("PORT"))
    inferred_env = "production" if hosted_runtime else "development"
    app_env = os.getenv("APP_ENV", inferred_env).strip().lower()
    if app_env not in {"development", "production"}:
        raise ConfigError("APP_ENV doit valoir development ou production.")
    if hosted_runtime and app_env != "production":
        raise ConfigError("Les services hébergés doivent utiliser APP_ENV=production.")
    database_url = normalize_database_url(_required("DATABASE_URL", "URL de connexion MySQL"))
    jwt_secret = _required("JWT_SECRET", "clé secrète pour signer les jetons JWT")
    if app_env == "production" and (len(jwt_secret.encode("utf-8")) < 32 or jwt_secret.lower() in {"change-me-to-a-long-random-string", "secret", "changeme"}):
        raise ConfigError("En production, JWT_SECRET doit contenir au moins 32 octets aléatoires.")
    origins_value = os.getenv("CORS_ORIGINS", "http://localhost:5173" if app_env == "development" else "")
    origins = [o.strip().rstrip("/") for o in origins_value.split(",") if o.strip()]
    try:
        parsed_origins = [urlsplit(origin) for origin in origins]
    except ValueError as exc:
        raise ConfigError("CORS_ORIGINS contient une origine mal formée.") from exc
    invalid_origins = any(not parsed.scheme or not parsed.netloc or parsed.path or parsed.query or parsed.fragment or "*" in origin
                          for origin, parsed in zip(origins, parsed_origins))
    if invalid_origins:
        raise ConfigError("Chaque origine CORS doit être une origine exacte (schéma + hôte, sans chemin ni joker).")
    if app_env == "production" and (not origins or any(parsed.scheme != "https" or "localhost" in (parsed.hostname or "").lower() for parsed in parsed_origins)):
        raise ConfigError("En production, CORS_ORIGINS doit contenir uniquement les origines HTTPS exactes du frontend.")
    secure_default = app_env == "production"
    secure_value = os.getenv("SESSION_COOKIE_SECURE", str(secure_default)).strip().lower()
    if secure_value not in {"true", "false", "1", "0"}:
        raise ConfigError("SESSION_COOKIE_SECURE doit valoir true ou false.")
    cookie_secure = secure_value in {"true", "1"}
    if app_env == "production" and not cookie_secure:
        raise ConfigError("SESSION_COOKIE_SECURE=true est obligatoire en production.")
    same_site = os.getenv("SESSION_COOKIE_SAMESITE", "lax").strip().lower()
    if same_site not in {"lax", "strict", "none"} or (same_site == "none" and not cookie_secure):
        raise ConfigError("SESSION_COOKIE_SAMESITE doit valoir lax, strict ou none; none exige SESSION_COOKIE_SECURE=true.")
    try:
        jwt_expire_hours = int(os.getenv("JWT_EXPIRE_HOURS", "2"))
    except ValueError as exc:
        raise ConfigError("JWT_EXPIRE_HOURS doit être un entier entre 1 et 24.") from exc
    if not 1 <= jwt_expire_hours <= 24:
        raise ConfigError("JWT_EXPIRE_HOURS doit être un entier entre 1 et 24.")
    app_now = os.getenv("APP_NOW", "").strip()
    if app_env == "production" and app_now:
        raise ConfigError("APP_NOW doit être vide en production afin d'utiliser l'heure réelle.")
    try:
        fixed_now = datetime.fromisoformat(app_now) if app_now else None
    except ValueError as exc:
        raise ConfigError("APP_NOW doit être une date ISO 8601, par exemple 2026-11-18T08:00:00") from exc
    return Settings(database_url=database_url, jwt_secret=jwt_secret, cors_origins=origins, app_env=app_env,
                    jwt_expire_hours=jwt_expire_hours, session_cookie_secure=cookie_secure,
                    session_cookie_samesite=same_site, fixed_now=fixed_now)
