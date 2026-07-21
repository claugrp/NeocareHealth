from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.crud import get_user_by_email, create_user
from app.schemas.schemas import UserCreate,UserResponse
from app.db.database import get_db

# Inicializo el enrutador específico para las operaciones de usuario.
# El prefijo "/users" se aplicará automáticamente a todas las rutas de este archivo.
router = APIRouter(
    prefix="/users",
    tags=["Users"]
)

# Defino el endpoint para registrar un nuevo usuario mediante el método POST.
# Especifico el modelo de respuesta esperado y el código HTTP 201 (Creado) para el éxito.
@router.post("/", response_model= UserResponse, status_code=status.HTTP_201_CREATED)
def register_user(user: UserCreate, db: Session = Depends(get_db)):
    # Compruebo en la base de datos si ya existe un usuario registrado con ese correo electrónico.
    db_user = get_user_by_email(db, email=user.email)
    
    if db_user:
        # Si el correo ya existe, detengo la ejecución y devuelvo un error HTTP 400.
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El correo electrónico ya está registrado en el sistema."
        )
    
    # Si el correo es nuevo, delego la creación a mi capa CRUD y devuelvo el usuario generado.
    return create_user(db=db, user=user)