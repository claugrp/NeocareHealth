from pydantic import BaseModel, EmailStr, Field
from datetime import datetime, date
from typing import Optional, List


# --- ESQUEMAS DE USUARIO ---

# Defino las propiedades comunes que siempre tendrá un usuario
class UserBase(BaseModel):
    email: EmailStr

# Defino el esquema estricto para cuando el frontend pide crear un usuario
# Hereda el email de UserBase y añado la contraseña obligatoria
class UserCreate(UserBase):
    password: str = Field(..., min_length=8, description="La contraseña debe tener al menos 8 caracteres")

# Defino el esquema de respuesta. 
# Jamás debo devolver la contraseña al frontend, por lo que heredo de UserBase y añado metadatos.
class UserResponse(UserBase):
    id: int
    created_at: datetime | None = None 

    class Config:
        # Instruyo a Pydantic para que entienda cómo leer objetos de SQLAlchemy, no solo diccionarios.
        from_attributes = True






# --- ESQUEMAS DE TARJETA ---

# Defino la estructura base de una tarjeta
class CardBase(BaseModel):
    title: str = Field(..., max_length=100)
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    position: float = 0.0
    is_archived: bool = False

# Defino los datos necesarios para crear una tarjeta nueva
class CardCreate(CardBase):
    list_id: int
    priority: str | None = "Normal"
    tags: str | None = ""

# Defino la estructura de salida cuando el frontend solicita ver una tarjeta
class CardResponse(CardBase):
    id: int
    list_id: int
    creator_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    priority: str | None = "Normal"
    tags: str | None = ""

    class Config:
        from_attributes = True



class CardUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    list_id: int | None = None
    position: float | None = None      # Necesario para mover la tarjeta de orden
    due_date: datetime | None = None   # Necesario para editar plazos medicos
    is_archived: bool | None = None    # Necesario para archivar tarjetas
    priority: str | None = None
    tags: str | None = None
    
    
    class Config:
        extra = "ignore"
        
            






# --- ESQUEMAS DE LISTA ---

class ListBase(BaseModel):
    title: str = Field(..., max_length=100)
    position: float = 0.0

class ListCreate(ListBase):
    pass # Por ahora no necesitamos datos extra para crearla

class ListResponse(ListBase):
    id: int
    created_at: datetime | None = None
    # Opcional: podrías añadir un campo para ver las tarjetas que contiene

    class Config:
        from_attributes = True        



# --- ESQUEMAS DE AUTENTICACION ---

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str

class TokenData(BaseModel):
    email: str | None = None


class GoogleToken(BaseModel):
    token: str


# --- NUEVOS ESQUEMAS: REGISTRO DE TIEMPO (TIME LOGS) ---

class TimeLogBase(BaseModel):
    hours: float
    log_date: date
    description: str | None = ""

class TimeLogCreate(TimeLogBase):
    card_id: int

class TimeLogResponse(TimeLogBase):
    id: int
    user_id: int
    card_id: int

    class Config:
        from_attributes = True # Necesario para que Pydantic lea de SQLAlchemy




