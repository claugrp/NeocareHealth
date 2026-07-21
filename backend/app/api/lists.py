from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.db.database import get_db
from app.schemas.schemas import ListCreate, ListResponse
from app.crud import create_list, get_lists
from app import crud

# Nuevas importaciones necesarias para los permisos
from app.models.models import User
from app.api.auth import get_current_user

router = APIRouter(
    prefix="/lists",
    tags=["Lists"]
)

@router.post("/", response_model=ListResponse, status_code=status.HTTP_201_CREATED)
def create_new_list(list_data: ListCreate, db: Session = Depends(get_db)):
    return create_list(db=db, list_data=list_data)

@router.get("/", response_model=List[ListResponse])
def read_lists(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return get_lists(db, skip=skip, limit=limit)

@router.delete("/{list_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_list(list_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # 1. Comprobación de seguridad por rol
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Solo los administradores pueden borrar listas."
        )

    # 2. Lógica de borrado 
    deleted_list = crud.delete_list(db=db, list_id=list_id)
    if deleted_list is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lista no encontrada")
    
    # En un código 204 (No Content), FastAPI espera que no devolvamos nada
    return