from sqlalchemy import Column, Integer, String, ForeignKey, Float, DateTime, Table, Boolean, Date, func
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.database import Base
import datetime

# Tabla intermedia
card_members = Table(
    "card_members",
    Base.metadata,
    Column("card_id", Integer, ForeignKey("cards.id"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id"), primary_key=True)
)

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    boards = relationship("Board", back_populates="owner")
    created_cards = relationship("Card", back_populates="creator")
    cards = relationship("Card", secondary=card_members, back_populates="members")
    time_logs = relationship("TimeLog", back_populates="user")
    role = Column(String, default="medic")

class Board(Base):
    __tablename__ = "boards"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    owner_id = Column(Integer, ForeignKey("users.id"), index=True)
    owner = relationship("User", back_populates="boards")
    lists = relationship("BoardList", back_populates="board", cascade="all, delete-orphan")

class BoardList(Base):
    __tablename__ = "lists"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    board_id = Column(Integer, ForeignKey("boards.id"), index=True)
    position = Column(Integer, nullable=False)
    board = relationship("Board", back_populates="lists")
    cards = relationship("Card", back_populates="board_list", cascade="all, delete-orphan")

class Card(Base):
    __tablename__ = "cards"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    list_id = Column(Integer, ForeignKey("lists.id"), index=True)
    creator_id = Column(Integer, ForeignKey("users.id"))
    due_date = Column(DateTime(timezone=True), nullable=True)
    position = Column(Float, nullable=False)
    is_archived = Column(Boolean, default=False, nullable=False)
    priority = Column(String, default="Normal")
    tags = Column(String, default="")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    board_list = relationship("BoardList", back_populates="cards")
    creator = relationship("User", back_populates="created_cards")
    members = relationship("User", secondary=card_members, back_populates="cards")
    time_logs = relationship("TimeLog", back_populates="card", cascade="all, delete-orphan")

class TimeLog(Base):
    __tablename__ = "time_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    card_id = Column(Integer, ForeignKey("cards.id"), index=True)
    hours = Column(Float, nullable=False)
    log_date = Column(Date, default=datetime.date.today)
    description = Column(String, default="")
    user = relationship("User", back_populates="time_logs")
    card = relationship("Card", back_populates="time_logs")

  
class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    card_id = Column(Integer, ForeignKey("cards.id"), index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    action = Column(String, nullable=False)
    details = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())