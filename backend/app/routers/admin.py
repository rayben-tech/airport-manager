"""Admin endpoints (require_admin): dashboard stats computed from the database, CRUD and a read-only user list."""

from datetime import date, datetime, time, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel
from sqlalchemy import and_, exists, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from ..deps import AdminUser, DbSession, Now, require_admin
from ..models import FLIGHT_STATUSES, Aircraft, AircraftModel, Airline, Base, Booking, BroadcastAlert, Flight, FlightChangeLog, Gate, Notification, Shop, Terminal, User
from ..schemas import (AdminAlertIn, AdminAlertOut, AdminStats, AdminUserOut, AircraftAdminOut, AircraftIn, AircraftModelOut, AircraftUpdate, AirlineIn, AirlineOut, AirlineUpdate,
                       AdminFlightChangeOut, FlightAdminOut, FlightIn, FlightUpdate, GateAdminOut, GateIn, GateUpdate, GateUsage, ShopAdminOut, ShopIn, ShopUpdate,
                       StatusShare, TerminalIn, TerminalOut, TerminalUpdate)
from .flights import day_condition

router = APIRouter(prefix="/admin", tags=["Administration"], dependencies=[Depends(require_admin)])

MYSQL_ERRORS = {
    1062: (status.HTTP_409_CONFLICT, "Cette valeur existe déjà (doublon)."),
    1451: (status.HTTP_409_CONFLICT, "Suppression impossible : cet élément est utilisé par d'autres données."),
    1452: (status.HTTP_422_UNPROCESSABLE_CONTENT, "Référence inconnue : un identifiant lié n'existe pas."),
    3819: (status.HTTP_422_UNPROCESSABLE_CONTENT, "Valeur refusée par une contrainte de la base de données."),
}


def commit(db: Session) -> None:
    # Saves changes in the database and turns errors into clear messages
    """Commit and turn MySQL integrity errors into clear HTTP errors."""
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        code = exc.orig.args[0] if exc.orig is not None and exc.orig.args else None
        http_status, message = MYSQL_ERRORS.get(code, (status.HTTP_409_CONFLICT, "Conflit avec les données existantes."))
        raise HTTPException(http_status, message) from None


# ---------------------------------------------------------------- stats
@router.get("/stats", response_model=AdminStats, summary="Tableau de bord (calculé depuis la base)")
def stats(db: DbSession, now: Now, day: date | None = Query(None, alias="date", description="Jour (par défaut : aujourd'hui)")) -> AdminStats:
    # Calculates the admin dashboard stats
    day = day or now.date()
    in_day = day_condition(day)
    rows = db.execute(select(Flight.direction, Flight.status, func.count()).where(in_day).group_by(Flight.direction, Flight.status)).all()
    total = sum(n for _, _, n in rows)
    by_status = {s: 0 for s in FLIGHT_STATUSES}
    for _, s, n in rows:
        by_status[s] += n
    distribution = [StatusShare(status=s, count=n, percent=round(n * 100 / total, 1) if total else 0.0) for s, n in by_status.items() if n]
    start, end = datetime.combine(day, time.min), datetime.combine(day + timedelta(days=1), time.min)
    top = db.execute(
        select(Gate.gate_code, func.count(Flight.id).label("departures"))
        .join(Flight, and_(Flight.gate_id == Gate.id, Flight.direction == "departure", Flight.departs_at >= start, Flight.departs_at < end))
        .group_by(Gate.id, Gate.gate_code).order_by(func.count(Flight.id).desc(), Gate.gate_code).limit(3)
    ).all()
    return AdminStats(
        date=day, total=total,
        departures=sum(n for d, _, n in rows if d == "departure"), arrivals=sum(n for d, _, n in rows if d == "arrival"),
        delayed=by_status["delayed"], cancelled=by_status["cancelled"], status_distribution=distribution,
        top_gates=[GateUsage(gate_code=code, departures=n) for code, n in top],
    )


# ---------------------------------------------------------------- generic CRUD
def crud(path: str, model: type[Base], create_schema: type[BaseModel], update_schema: type[BaseModel], out: type[BaseModel],
         label: str, order_by, before_save=None) -> None:
    # Creates the list/get/create/update/delete routes for a table
    """GET list, GET one, POST, PUT (partial) and DELETE for one table."""

    def get_or_404(db: Session, item_id: int):
        # Finds an item by id, or 404 error
        obj = db.get(model, item_id)
        if obj is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, f"{label} introuvable.")
        return obj

    def list_items(db: DbSession):
        # Lists all items
        return list(db.scalars(select(model).order_by(order_by)).all())

    def get_item(item_id: int, db: DbSession):
        # Gets one item
        return get_or_404(db, item_id)

    def create_item(payload: create_schema, db: DbSession):  # type: ignore[valid-type]
        # Creates an item
        obj = model(**payload.model_dump())
        if before_save:
            before_save(obj)
        db.add(obj)
        commit(db)
        db.refresh(obj)
        return obj

    def update_item(item_id: int, payload: update_schema, db: DbSession, user: AdminUser, now: Now):  # type: ignore[valid-type]
        # Updates an item
        obj = get_or_404(db, item_id)
        values = payload.model_dump(exclude_unset=True)
        flight_changes: list[tuple[str, str | None, str | None]] = []
        for key, value in values.items():
            if model is Flight and key in {"status", "gate_id"}:
                old_value = getattr(obj, key)
                if key == "gate_id":
                    old_gate = db.get(Gate, old_value) if old_value is not None else None
                    new_gate = db.get(Gate, value) if value is not None else None
                    old_text = old_gate.gate_code if old_gate else None
                    new_text = new_gate.gate_code if new_gate else None
                else:
                    old_text = str(old_value) if old_value is not None else None
                    new_text = str(value) if value is not None else None
                if old_text != new_text:
                    flight_changes.append((key, old_text, new_text))
            setattr(obj, key, value)
        if before_save:
            before_save(obj)
        if model is Flight and flight_changes:
            for field_name, old_value, new_value in flight_changes:
                db.add(FlightChangeLog(flight_id=obj.id, changed_by_id=user.id, field_name=field_name,
                                       old_value=old_value, new_value=new_value, changed_at=now))
            user_ids = db.scalars(select(Booking.user_id).where(Booking.flight_id == obj.id, Booking.status == "confirmed").distinct()).all()
            changed = dict((field, new) for field, _, new in flight_changes)
            details = []
            if "status" in changed:
                details.append(f"Statut mis a jour : {changed['status']}.")
            if "gate_id" in changed:
                details.append(f"Porte : {changed['gate_id'] or 'a confirmer'}.")
            body = f"Le vol {obj.flight_number} a ete modifie. " + " ".join(details)
            db.add_all(Notification(user_id=user_id, title=f"Mise a jour du vol {obj.flight_number}", body=body,
                                    is_read=False, created_at=now) for user_id in user_ids)
        commit(db)
        db.refresh(obj)
        return obj

    def delete_item(item_id: int, db: DbSession) -> Response:
        # Deletes an item
        db.delete(get_or_404(db, item_id))
        commit(db)
        return Response(status_code=status.HTTP_204_NO_CONTENT)

    name = path.replace("-", "_")
    router.add_api_route(f"/{path}", list_items, methods=["GET"], response_model=list[out], name=f"list_{name}", summary=f"Lister : {label}")
    router.add_api_route(f"/{path}/{{item_id}}", get_item, methods=["GET"], response_model=out, name=f"get_{name}", summary=f"Lire : {label}")
    router.add_api_route(f"/{path}", create_item, methods=["POST"], response_model=out, status_code=201, name=f"create_{name}",
                         summary=f"Créer : {label}")
    router.add_api_route(f"/{path}/{{item_id}}", update_item, methods=["PUT"], response_model=out, name=f"update_{name}",
                         summary=f"Modifier : {label}")
    router.add_api_route(f"/{path}/{{item_id}}", delete_item, methods=["DELETE"], status_code=204, name=f"delete_{name}",
                         summary=f"Supprimer : {label}")


def check_flight(f: Flight) -> None:
    # Checks a flight is valid and calculates its duration
    if f.arrives_at <= f.departs_at:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "L'arrivée doit être après le départ.")
    if f.origin_airport_id == f.destination_airport_id:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "L'aéroport de départ et d'arrivée doivent être différents.")
    f.duration_minutes = int((f.arrives_at - f.departs_at).total_seconds() // 60)


def check_shop(s: Shop) -> None:
    # Checks a shop's hours are valid
    if s.closes_at <= s.opens_at:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "L'heure de fermeture doit être après l'heure d'ouverture.")


crud("flights", Flight, FlightIn, FlightUpdate, FlightAdminOut, "Vol", Flight.departs_at, before_save=check_flight)
crud("airlines", Airline, AirlineIn, AirlineUpdate, AirlineOut, "Compagnie", Airline.name)
crud("aircraft", Aircraft, AircraftIn, AircraftUpdate, AircraftAdminOut, "Avion", Aircraft.registration)
crud("gates", Gate, GateIn, GateUpdate, GateAdminOut, "Porte", Gate.gate_code)
crud("terminals", Terminal, TerminalIn, TerminalUpdate, TerminalOut, "Terminal", Terminal.terminal_code)
crud("shops", Shop, ShopIn, ShopUpdate, ShopAdminOut, "Commerce", Shop.id, before_save=check_shop)


@router.get("/aircraft-models", response_model=list[AircraftModelOut], summary="Modèles d'avions disponibles")
def list_aircraft_models(db: DbSession) -> list[AircraftModel]:
    # Lists the aircraft models
    return list(db.scalars(select(AircraftModel).order_by(AircraftModel.name)).all())


# ---------------------------------------------------------------- users (read only, never the password hash)
@router.get("/users", response_model=list[AdminUserOut], summary="Utilisateurs (lecture seule)")
def list_users(db: DbSession) -> list[AdminUserOut]:
    # Lists all users
    users = db.scalars(select(User).options(selectinload(User.passenger), selectinload(User.employee)).order_by(User.id)).all()
    return [
        AdminUserOut(id=u.id, email=u.email, first_name=u.first_name, last_name=u.last_name, user_role=u.user_role, created_at=u.created_at,
                     loyalty_tier=u.passenger.loyalty_tier if u.passenger else None, job_title=u.employee.job_title if u.employee else None)
        for u in users
    ]


@router.post("/alerts", response_model=AdminAlertOut, summary="Diffuser une alerte a tous les comptes")
def broadcast_alert(payload: AdminAlertIn, db: DbSession, now: Now, user: AdminUser) -> AdminAlertOut:
    # Sends an alert to the users
    user_ids = db.scalars(select(User.id).order_by(User.id)).all()
    if not user_ids:
        raise HTTPException(status.HTTP_409_CONFLICT, "Aucun compte utilisateur a notifier.")

    title = f"ALERTE - {payload.title}"
    expires_at = now + timedelta(hours=payload.expires_in_hours) if payload.expires_in_hours else None
    alert = BroadcastAlert(
        title=title,
        body=payload.message,
        created_by_id=user.id,
        created_at=now,
        expires_at=expires_at,
        is_active=True,
        recipient_count=len(user_ids),
    )
    db.add(alert)
    db.flush()
    db.add_all(
        Notification(user_id=user_id, title=title, body=payload.message, is_read=False, created_at=now, broadcast_alert_id=alert.id)
        for user_id in user_ids
    )
    commit(db)
    return AdminAlertOut(id=alert.id, body=alert.body, recipients=len(user_ids), title=title, created_at=now,
                         expires_at=expires_at, is_active=True)


@router.get("/flight-changes", response_model=list[AdminFlightChangeOut], summary="Historique des changements de vols")
def list_flight_changes(db: DbSession, limit: int = Query(50, ge=1, le=100)) -> list[AdminFlightChangeOut]:
    # Lists the history of flight changes
    rows = db.execute(
        select(FlightChangeLog, Flight.flight_number, User.email)
        .join(Flight, Flight.id == FlightChangeLog.flight_id)
        .outerjoin(User, User.id == FlightChangeLog.changed_by_id)
        .order_by(FlightChangeLog.changed_at.desc(), FlightChangeLog.id.desc())
        .limit(limit)
    ).all()
    return [AdminFlightChangeOut(id=change.id, flight_id=change.flight_id, flight_number=number,
                                 field_name=change.field_name, old_value=change.old_value, new_value=change.new_value,
                                 changed_at=change.changed_at, changed_by_email=email)
            for change, number, email in rows]


@router.get("/alerts", response_model=list[AdminAlertOut], summary="Historique des alertes diffusees")
def list_broadcast_alerts(db: DbSession, now: Now, limit: int = Query(50, ge=1, le=100)) -> list[AdminAlertOut]:
    # Lists the alerts sent
    alerts = db.scalars(select(BroadcastAlert).order_by(BroadcastAlert.created_at.desc(), BroadcastAlert.id.desc()).limit(limit)).all()
    return [
        AdminAlertOut(
            id=alert.id,
            body=alert.body,
            recipients=alert.recipient_count,
            title=alert.title,
            created_at=alert.created_at,
            expires_at=alert.expires_at,
            is_active=alert.is_active and (alert.expires_at is None or alert.expires_at > now),
        )
        for alert in alerts
    ]


@router.patch("/alerts/{alert_id}/close", response_model=AdminAlertOut, summary="Desactiver une alerte pour tous")
def close_broadcast_alert(alert_id: int, db: DbSession, now: Now) -> AdminAlertOut:
    # Closes an alert
    alert = db.get(BroadcastAlert, alert_id)
    if alert is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Alerte introuvable.")
    alert.is_active = False
    commit(db)
    return AdminAlertOut(
        id=alert.id,
        body=alert.body,
        recipients=alert.recipient_count,
        title=alert.title,
        created_at=alert.created_at,
        expires_at=alert.expires_at,
        is_active=False,
    )
