from sqlalchemy.orm import Session
# Importa directamente las clases del archivo models.py que está en la subcarpeta models
from app.models.models import User, Card, BoardList, TimeLog ,AuditLog
from app.schemas.schemas import UserCreate, CardCreate, ListCreate, CardUpdate, TimeLogCreate
from app.core.security import get_password_hash
import os
import json
from datetime import datetime

# Ahora ya no necesitas usar "models.Card", usa "Card" directamente

# Ahora, en todo el archivo, usaremos 'm.Card', 'm.User', etc.
print(dir())
# --- USUARIOS ---
def get_user_by_email(db: Session, email: str):
    return db.query(User).filter(User.email == email).first()

def create_user(db: Session, user: UserCreate):
    hashed_password = get_password_hash(user.password)
    db_user = User(email=user.email, hashed_password=hashed_password)
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

# --- TARJETAS ---
def create_card(db: Session, card: CardCreate, creator_id: int):
    db_card = Card(**card.model_dump(), creator_id=creator_id)
    db.add(db_card)
    db.commit()
    db.refresh(db_card)
    return db_card

def get_cards(db: Session, skip: int = 0, limit: int = 100):
    return db.query(Card).order_by(Card.position.asc()).offset(skip).limit(limit).all()

def update_card(db: Session, card_id: int, card_data: CardUpdate):
    db_card = db.query(Card).filter(Card.id == card_id).first()
    if db_card:
        update_data = card_data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_card, key, value)
        db.commit()
        db.refresh(db_card)
    return db_card

def delete_card(db: Session, card_id: int):
    db_card = db.query(Card).filter(Card.id == card_id).first()
    if db_card:
        db.delete(db_card)
        db.commit()
    return db_card

# --- LISTAS ---
def create_list(db: Session, list_data: ListCreate):
    db_list = BoardList(**list_data.model_dump())
    db.add(db_list)
    db.commit()
    db.refresh(db_list)
    return db_list

def get_lists(db: Session, skip: int = 0, limit: int = 100):
    return db.query(BoardList).offset(skip).limit(limit).all()

def delete_list(db: Session, list_id: int):
    db_list = db.query(BoardList).filter(BoardList.id == list_id).first()
    if db_list:
        db.delete(db_list)
        db.commit()
    return db_list

# --- REGISTRO DE TIEMPO ---
def create_time_log(db: Session, time_log: TimeLogCreate, user_id: int):
    db_time_log = TimeLog(**time_log.model_dump(), user_id=user_id)
    db.add(db_time_log)
    db.commit()
    db.refresh(db_time_log)
    return db_time_log

def get_time_logs_by_card(db: Session, card_id: int):
    return db.query(TimeLog).filter(TimeLog.card_id == card_id).all()


def log_action(db: Session, card_id: int, user_id: int, action: str, details: str):
    # 1. Guardar en la Base de Datos (para la lectura rápida de los últimos 50)
    db_log = AuditLog(card_id=card_id, user_id=user_id, action=action, details=details)
    db.add(db_log)
    db.commit()
    db.refresh(db_log)
    
    # 2. EXTRA: Guardar en el archivo JSON histórico anual
    try:
        current_year = datetime.now().year
        log_folder = "historical_logs"
        log_filename = f"{log_folder}/logs_{current_year}.json"
        
        # Aseguramos que la carpeta exista
        if not os.path.exists(log_folder):
            os.makedirs(log_folder)
            
        log_entry = {
            "timestamp": datetime.now().isoformat(),
            "card_id": card_id,
            "user_id": user_id,
            "action": action,
            "details": details
        }
        
        # Leemos el archivo actual o creamos una lista vacía si es nuevo año
        if os.path.exists(log_filename):
            with open(log_filename, "r+", encoding="utf-8") as file:
                try:
                    data = json.load(file)
                except json.JSONDecodeError:
                    data = []
                data.append(log_entry)
                file.seek(0)
                json.dump(data, file, indent=4, ensure_ascii=False)
                file.truncate()
        else:
            with open(log_filename, "w", encoding="utf-8") as file:
                json.dump([log_entry], file, indent=4, ensure_ascii=False)
                
    except Exception as e:
        print(f"Error al guardar el log histórico en JSON: {e}")