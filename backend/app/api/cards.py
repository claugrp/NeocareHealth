from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List

from app.db.database import get_db
from app.models.models import Card, TimeLog, AuditLog, User
from app.schemas.schemas import CardCreate, CardResponse, CardUpdate, TimeLogCreate, TimeLogResponse
from app.crud import (
    create_card, get_cards, update_card, delete_card, 
    create_time_log, get_time_logs_by_card, log_action
)
from app.api.auth import get_current_user

router = APIRouter(prefix="/cards", tags=["Cards"])

@router.post("/", response_model=CardResponse, status_code=status.HTTP_201_CREATED)
def create_new_card(card: CardCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return create_card(db=db, card=card, creator_id=current_user.id)

@router.get("/", response_model=List[CardResponse])
def read_cards(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return get_cards(db, skip=skip, limit=limit)

@router.put("/{card_id}", response_model=CardResponse)
def edit_card(
    card_id: int, 
    card_data: CardUpdate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    updated_card = update_card(db=db, card_id=card_id, card_data=card_data)
    if not updated_card:
        raise HTTPException(status_code=404, detail="Tarjeta no encontrada")
    
    # Auditoría: Registramos el cambio
    action = "MOVER" if card_data.list_id is not None else "EDITAR"
    log_action(db, card_id, current_user.id, action, str(card_data.model_dump(exclude_unset=True)))
    
    return updated_card

@router.delete("/{card_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_card(card_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # 1. Comprobación de seguridad por rol
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Solo los administradores pueden borrar tarjetas."
        )

    deleted_card = delete_card(db=db, card_id=card_id)
    if not deleted_card:
        raise HTTPException(status_code=404, detail="Tarjeta no encontrada")
    
    # Auditoría: Registramos borrado
    log_action(db, card_id, current_user.id, "BORRAR", f"Tarjeta {card_id} eliminada")
    return None

@router.post("/{card_id}/time", response_model=TimeLogResponse)
def add_time_log(card_id: int, time_log: TimeLogCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    time_log.card_id = card_id
    return create_time_log(db=db, time_log=time_log, user_id=current_user.id)

@router.get("/{card_id}/time", response_model=List[TimeLogResponse])
def read_time_logs(card_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return get_time_logs_by_card(db=db, card_id=card_id)

@router.get("/analytics/hours-summary")
def get_hours_summary(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    results = db.query(Card.title, func.sum(TimeLog.hours).label("total_hours"))\
        .join(TimeLog)\
        .group_by(Card.title)\
        .all()
    return [{"name": r[0], "hours": float(r[1]) if r[1] else 0} for r in results]

# --- RUTA: OBTENER ÚLTIMOS LOGS ---
@router.get("/analytics/audit-logs")
def get_audit_logs(limit: int = 50, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Hacemos un join con User para obtener el email del responsable
    results = db.query(AuditLog, User.email)\
        .join(User, AuditLog.user_id == User.id)\
        .order_by(AuditLog.created_at.desc())\
        .limit(limit).all()
    
    return [
        {
            "id": log.id,
            "card_id": log.card_id,
            "user_email": email,
            "action": log.action,
            "details": log.details,
            "timestamp": log.created_at
        }
        for log, email in results
    ]