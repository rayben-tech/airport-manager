"""FastAPI application: Airport Manager API (run from backend/: uvicorn app.main:app --reload)."""

from contextlib import asynccontextmanager
import json
import logging
from time import perf_counter
from uuid import uuid4

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from starlette.exceptions import HTTPException as StarletteHTTPException

from .config import get_settings
from .db import engine
from .routers import admin, auth, flights, locations, me, navigation, offers

settings = get_settings()  # fails early with a clear message if DATABASE_URL or JWT_SECRET is missing
access_logger = logging.getLogger("airport_manager.access")
access_logger.setLevel(logging.INFO)
access_logger.propagate = False
access_handler = logging.StreamHandler()
access_handler.setFormatter(logging.Formatter("%(message)s"))
access_logger.addHandler(access_handler)

DEMO_EMAILS = (
    "voyageur@email.com", "admin@airport.ma", "salma.idrissi@airport.ma", "omar.tazi@airport.ma",
    "leila.fassi@airport.ma", "yassine.amrani@email.com", "sara.benali@email.com",
    "mehdi.chraibi@email.com", "ines.lahlou@email.com",
)


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Runs at server start and stop
    if settings.app_env == "production":
        placeholders = ", ".join(f":email{i}" for i in range(len(DEMO_EMAILS)))
        params = {f"email{i}": email for i, email in enumerate(DEMO_EMAILS)}
        with engine.connect() as connection:
            seeded = connection.execute(text(f"SELECT email FROM users WHERE email IN ({placeholders}) LIMIT 1"), params).first()
        if seeded:
            raise RuntimeError("Production database contains public demo accounts. Remove all seeded demo users before launch.")
    yield

app = FastAPI(
    title="Airport Manager API",
    version="1.0.0",
    docs_url=None if settings.app_env == "production" else "/docs",
    redoc_url=None if settings.app_env == "production" else "/redoc",
    openapi_url=None if settings.app_env == "production" else "/openapi.json",
    lifespan=lifespan,
    description="API de l'application Aéroport Mohammed V (CMN). Authentification par cookie de session sécurisé.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Accept", "Authorization", "Content-Type"],
    expose_headers=["X-Request-ID"],
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    # Adds security headers to every response
    request_id = uuid4().hex
    request.state.request_id = request_id
    started = perf_counter()
    origin = request.headers.get("origin")
    if request.method.upper() not in {"GET", "HEAD", "OPTIONS"} and origin and origin.rstrip("/") not in settings.cors_origins:
        return JSONResponse({"detail": "Origine de la requête refusée."}, status_code=status.HTTP_403_FORBIDDEN)
    try:
        response = await call_next(request)
    except Exception:
        access_logger.error(json.dumps({"event": "request_failed", "request_id": request_id,
                                       "method": request.method, "path": request.url.path,
                                       "status": 500, "duration_ms": round((perf_counter() - started) * 1000, 2)}))
        raise
    response.headers["X-Request-ID"] = request_id
    access_logger.info(json.dumps({"event": "request", "request_id": request_id, "method": request.method,
                                   "path": request.url.path, "status": response.status_code,
                                   "duration_ms": round((perf_counter() - started) * 1000, 2)}))
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    if settings.app_env == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000"
    return response

DEFAULT_MESSAGES = {404: "Ressource introuvable.", 405: "Méthode non autorisée.", 401: "Authentification requise.", 403: "Accès refusé."}


@app.exception_handler(StarletteHTTPException)
async def http_error(_: Request, exc: StarletteHTTPException) -> JSONResponse:
    # Sends HTTP errors back as JSON
    detail = exc.detail if isinstance(exc.detail, str) and exc.detail not in ("Not Found", "Method Not Allowed") else None
    return JSONResponse({"detail": detail or DEFAULT_MESSAGES.get(exc.status_code, "Erreur.")}, status_code=exc.status_code,
                        headers=getattr(exc, "headers", None))


@app.exception_handler(RequestValidationError)
async def validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
    # Sends invalid data errors back as a clear message
    errors = [{"champ": ".".join(str(p) for p in e.get("loc", ()) if p != "body"), "message": str(e.get("msg", "")).replace("Value error, ", "")}
              for e in exc.errors()]
    return JSONResponse({"detail": "Données invalides.", "erreurs": errors}, status_code=status.HTTP_422_UNPROCESSABLE_CONTENT)


@app.exception_handler(SQLAlchemyError)
async def database_error(_: Request, exc: SQLAlchemyError) -> JSONResponse:
    # Sends database errors back as a clear message
    return JSONResponse({"detail": "Erreur de base de données. Réessayez plus tard."}, status_code=status.HTTP_503_SERVICE_UNAVAILABLE)


@app.get("/api/health", tags=["Santé"], summary="État de l'API et de la base de données")
def health() -> JSONResponse:
    # Checks that the server is running
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except SQLAlchemyError:
        return JSONResponse({"status": "error", "detail": "Base de données inaccessible."}, status_code=status.HTTP_503_SERVICE_UNAVAILABLE)
    return JSONResponse({"status": "ok"})


for module in (auth, flights, me, locations, offers, navigation, admin):
    app.include_router(module.router, prefix="/api")
