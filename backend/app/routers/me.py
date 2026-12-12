from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, HTTPException, Query, Response, status
from sqlalchemy import case, delete, exists, func, or_, select
from sqlalchemy.orm import joinedload, selectinload

from ..deps import CurrentUser, DbSession, Now
from ..models import Booking, BroadcastAlert, Employee, FavoriteFlight, Flight, Location, Notification, Passenger, SavedLocation, User
from ..schemas import (BaggageItemOut, BaggageOut, BookingOut, FavoriteState, FlightSummary, LocationOut, NotificationOut, PassengerStats,
                       AccountDeleteIn, ProfileOut, ProfileUpdate, SavedState, UserOut, booking_out, flight_load_options, flight_summary,
                       location_load_options, location_out)
from ..config import get_settings
from ..security import verify_password

router = APIRouter(prefix="/me", tags=["Espace passager"])

BOOKING_FILTER = {"upcoming": "confirmed", "past": "completed", "cancelled": "cancelled"}


def booking_options() -> list:
    # What to load together with a booking (flight, baggage)
    return [joinedload(Booking.flight).options(*flight_load_options()), selectinload(Booking.baggage_items)]


def _profile(db: DbSession, user: CurrentUser) -> ProfileOut:
    # Builds the user's profile
    passenger = db.scalar(select(Passenger).where(Passenger.user_id == user.id))
    completed, confirmed, cancelled = db.execute(
        select(func.coalesce(func.sum(case((Booking.status == "completed", 1), else_=0)), 0),
               func.coalesce(func.sum(case((Booking.status == "confirmed", 1), else_=0)), 0),
               func.coalesce(func.sum(case((Booking.status == "cancelled", 1), else_=0)), 0)).where(Booking.user_id == user.id)
    ).one()
    return ProfileOut(
        id=user.id, email=user.email, first_name=user.first_name, last_name=user.last_name, user_role=user.user_role, created_at=user.created_at,
        phone=passenger.phone if passenger else None, nationality=passenger.nationality if passenger else None,
        loyalty_tier=passenger.loyalty_tier if passenger else None,
        rating=float(passenger.rating) if passenger and passenger.rating is not None else None,
        stats=PassengerStats(completed_flights=int(completed), confirmed_reservations=int(confirmed), cancelled_bookings=int(cancelled)),
    )


@router.get("", response_model=ProfileOut, summary="Profil et statistiques")
def get_profile(db: DbSession, user: CurrentUser) -> ProfileOut:
    # Gets the user's profile
    return _profile(db, user)


@router.put("", response_model=ProfileOut, summary="Modifier le profil")
def update_profile(payload: ProfileUpdate, db: DbSession, user: CurrentUser) -> ProfileOut:
    # Updates the user's profile
    data = payload.model_dump(exclude_unset=True)
    for field in ("first_name", "last_name"):
        if data.get(field):
            setattr(user, field, data[field].strip())
    if "phone" in data or "nationality" in data:
        passenger = db.scalar(select(Passenger).where(Passenger.user_id == user.id))
        if passenger is None:
            passenger = Passenger(user_id=user.id, loyalty_tier="standard")
            db.add(passenger)
        for field in ("phone", "nationality"):
            if field in data:
                setattr(passenger, field, data[field])
    db.commit()
    return _profile(db, user)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT, summary="Supprimer le compte et ses données associées")
def delete_account(payload: AccountDeleteIn, db: DbSession, user: CurrentUser, response: Response) -> Response:
    # Deletes the user's account
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Le mot de passe actuel est incorrect.")
    # Use a SQL-level delete so MySQL's declared ON DELETE actions perform the
    # dependent-data cleanup as one transaction (bookings, bags, favorites, etc.).
    db.execute(delete(User).where(User.id == user.id), execution_options={"synchronize_session": False})
    db.commit()
    settings = get_settings()
    response.delete_cookie(key=settings.session_cookie_name, path="/api", secure=settings.session_cookie_secure,
                           httponly=True, samesite=settings.session_cookie_samesite)
    return response


@router.get("/data-export", summary="Télécharger toutes les données du compte")
def export_account_data(db: DbSession, user: CurrentUser, now: Now) -> dict[str, object]:
    # Gives the user a copy of their data
    passenger = db.scalar(select(Passenger).where(Passenger.user_id == user.id))
    employee = db.scalar(select(Employee).where(Employee.user_id == user.id))
    bookings = db.scalars(
        select(Booking).where(Booking.user_id == user.id).order_by(Booking.created_at).options(*booking_options())
    ).all()
    favorites = db.scalars(
        select(FavoriteFlight).where(FavoriteFlight.user_id == user.id)
        .options(joinedload(FavoriteFlight.flight).options(*flight_load_options()))
    ).all()
    saved = db.scalars(
        select(SavedLocation).where(SavedLocation.user_id == user.id)
        .options(joinedload(SavedLocation.location).options(*location_load_options()))
    ).all()
    notifications = db.scalars(
        select(Notification).where(Notification.user_id == user.id).order_by(Notification.created_at)
    ).all()
    return {
        "format": "airport-manager-account-export-v2",
        "exportedAt": datetime.now(timezone.utc).isoformat(),
        "account": UserOut.model_validate(user).model_dump(by_alias=True, mode="json"),
        "passenger": ({"phone": passenger.phone, "nationality": passenger.nationality, "loyaltyTier": passenger.loyalty_tier,
                       "rating": float(passenger.rating) if passenger.rating is not None else None} if passenger else None),
        "employee": ({"jobTitle": employee.job_title, "terminalId": employee.terminal_id, "hiredAt": employee.hired_at.isoformat()}
                     if employee else None),
        "bookings": [booking_out(booking).model_dump(by_alias=True, mode="json") for booking in bookings],
        "favoriteFlights": [flight_summary(item.flight).model_dump(by_alias=True, mode="json") for item in favorites],
        "savedLocations": [location_out(item.location, now).model_dump(by_alias=True, mode="json") for item in saved],
        "notifications": [NotificationOut.model_validate(item).model_dump(by_alias=True, mode="json") for item in notifications],
    }


def _next_booking(db: DbSession, user: CurrentUser, now: Now) -> Booking | None:
    # Finds the user's next booking
    return db.scalar(
        select(Booking).join(Booking.flight)
        .where(Booking.user_id == user.id, Booking.status == "confirmed", Flight.departs_at >= now)
        .order_by(Flight.departs_at).limit(1).options(*booking_options())
    )


@router.get("/next-flight", response_model=BookingOut, summary="Prochain vol")
def next_flight(db: DbSession, user: CurrentUser, now: Now) -> BookingOut:
    # Gets the user's next flight
    booking = _next_booking(db, user, now)
    if booking is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Aucun vol à venir.")
    return booking_out(booking)


@router.get("/bookings", response_model=list[BookingOut], summary="Mes vols (à venir, passés, annulés)")
def my_bookings(
    db: DbSession,
    user: CurrentUser,
    status_: Literal["upcoming", "past", "cancelled"] = Query("upcoming", alias="status"),
) -> list[BookingOut]:
    # Lists the user's bookings
    stmt = select(Booking).join(Booking.flight).where(Booking.user_id == user.id, Booking.status == BOOKING_FILTER[status_])
    stmt = stmt.order_by(Flight.departs_at if status_ == "upcoming" else Flight.departs_at.desc())
    return [booking_out(b) for b in db.scalars(stmt.options(*booking_options())).unique().all()]


@router.get("/baggage", response_model=BaggageOut, summary="Bagages et tapis du prochain vol")
def my_baggage(db: DbSession, user: CurrentUser, now: Now) -> BaggageOut:
    # Gets the user's baggage
    booking = _next_booking(db, user, now)
    if booking is None:
        return BaggageOut(flight=None, booking_ref=None, belt_number=None, items=[])
    return BaggageOut(
        flight=flight_summary(booking.flight), booking_ref=booking.booking_ref,
        belt_number=booking.flight.baggage_belt.belt_number if booking.flight.baggage_belt else None,
        items=[BaggageItemOut.model_validate(i) for i in booking.baggage_items],
    )


@router.post("/bookings/{booking_id}/check-in", response_model=BookingOut, summary="Enregistrement en ligne")
def check_in(booking_id: int, db: DbSession, user: CurrentUser, now: Now) -> BookingOut:
    # Checks in for a booking
    booking = db.scalar(select(Booking).where(Booking.id == booking_id, Booking.user_id == user.id).options(*booking_options()))
    if booking is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Réservation introuvable.")
    if booking.status != "confirmed":
        raise HTTPException(status.HTTP_409_CONFLICT, "Seule une réservation confirmée peut être enregistrée.")
    if booking.flight.status == "cancelled":
        raise HTTPException(status.HTTP_409_CONFLICT, "Ce vol est annulé.")
    if booking.flight.departs_at <= now:
        raise HTTPException(status.HTTP_409_CONFLICT, "Ce vol est déjà parti.")
    if booking.checked_in_at is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Vous êtes déjà enregistré sur ce vol.")
    booking.checked_in_at = now.replace(microsecond=0)
    db.commit()
    return booking_out(booking)


# ---------------------------------------------------------------- favorites
@router.get("/favorites", response_model=list[FlightSummary], summary="Mes vols favoris")
def list_favorites(db: DbSession, user: CurrentUser) -> list[FlightSummary]:
    # Lists the user's favorite flights
    flights = db.scalars(select(Flight).join(FavoriteFlight, FavoriteFlight.flight_id == Flight.id)
                         .where(FavoriteFlight.user_id == user.id).order_by(Flight.departs_at).options(*flight_load_options())).unique().all()
    return [flight_summary(f) for f in flights]


@router.get("/favorites/{flight_id}", response_model=FavoriteState, summary="Ce vol est-il en favori ?")
def is_favorite(flight_id: int, db: DbSession, user: CurrentUser) -> FavoriteState:
    # Checks if a flight is a favorite
    return FavoriteState(flight_id=flight_id, is_favorite=db.get(FavoriteFlight, (user.id, flight_id)) is not None)


@router.post("/favorites/{flight_id}", response_model=FavoriteState, status_code=status.HTTP_201_CREATED, summary="Ajouter aux favoris")
def add_favorite(flight_id: int, db: DbSession, user: CurrentUser) -> FavoriteState:
    # Adds a flight to favorites
    if db.get(Flight, flight_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Vol introuvable.")
    if db.get(FavoriteFlight, (user.id, flight_id)) is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Ce vol est déjà dans vos favoris.")
    db.add(FavoriteFlight(user_id=user.id, flight_id=flight_id))
    db.commit()
    return FavoriteState(flight_id=flight_id, is_favorite=True)


@router.delete("/favorites/{flight_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Retirer des favoris")
def remove_favorite(flight_id: int, db: DbSession, user: CurrentUser) -> Response:
    # Removes a flight from favorites
    fav = db.get(FavoriteFlight, (user.id, flight_id))
    if fav is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ce vol n'est pas dans vos favoris.")
    db.delete(fav)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------- saved locations
@router.get("/saved-locations", response_model=list[LocationOut], summary="Mes lieux enregistrés")
def list_saved(db: DbSession, user: CurrentUser, now: Now) -> list[LocationOut]:
    # Lists the user's saved places
    locs = db.scalars(select(Location).join(SavedLocation, SavedLocation.location_id == Location.id)
                      .where(SavedLocation.user_id == user.id).order_by(Location.name).options(*location_load_options())).unique().all()
    return [location_out(loc, now) for loc in locs]


@router.get("/saved-locations/{location_id}", response_model=SavedState, summary="Ce lieu est-il enregistré ?")
def is_saved(location_id: int, db: DbSession, user: CurrentUser) -> SavedState:
    # Checks if a place is saved
    return SavedState(location_id=location_id, is_saved=db.get(SavedLocation, (user.id, location_id)) is not None)


@router.post("/saved-locations/{location_id}", response_model=SavedState, status_code=status.HTTP_201_CREATED, summary="Enregistrer un lieu")
def save_location(location_id: int, db: DbSession, user: CurrentUser) -> SavedState:
    # Saves a place
    if db.get(Location, location_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Lieu introuvable.")
    if db.get(SavedLocation, (user.id, location_id)) is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Ce lieu est déjà enregistré.")
    db.add(SavedLocation(user_id=user.id, location_id=location_id))
    db.commit()
    return SavedState(location_id=location_id, is_saved=True)


@router.delete("/saved-locations/{location_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Retirer un lieu enregistré")
def unsave_location(location_id: int, db: DbSession, user: CurrentUser) -> Response:
    # Removes a saved place
    saved = db.get(SavedLocation, (user.id, location_id))
    if saved is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ce lieu n'est pas enregistré.")
    db.delete(saved)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------- notifications
@router.get("/notifications", response_model=list[NotificationOut], summary="Mes notifications")
def list_notifications(db: DbSession, user: CurrentUser, now: Now) -> list[Notification]:
    # Lists the user's notifications
    active_broadcast = exists(
        select(BroadcastAlert.id).where(
            BroadcastAlert.id == Notification.broadcast_alert_id,
            BroadcastAlert.is_active.is_(True),
            or_(BroadcastAlert.expires_at.is_(None), BroadcastAlert.expires_at > now),
        )
    )
    return list(db.scalars(select(Notification).where(
        Notification.user_id == user.id,
        or_(Notification.broadcast_alert_id.is_(None), active_broadcast),
    )
                           .order_by(Notification.is_read, Notification.created_at.desc())).all())


@router.patch("/notifications/{notification_id}/read", response_model=NotificationOut, summary="Marquer comme lue")
def read_notification(notification_id: int, db: DbSession, user: CurrentUser) -> Notification:
    # Marks a notification as read
    n = db.scalar(select(Notification).where(Notification.id == notification_id, Notification.user_id == user.id))
    if n is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Notification introuvable.")
    n.is_read = True
    db.commit()
    return n
