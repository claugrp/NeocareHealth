from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db.database import engine
from app.models import models # Esto permite usar models.Base si el __init__.py de la carpeta models lo expone
# Si sigue fallando, la línea anterior cámbiala por: from app.models.models import Base as BaseModels
from app.api import users, cards, lists, auth

# Si en tu __init__.py de la carpeta models no has expuesto 'Base', 
# lo más seguro es importar Base directamente de la carpeta donde esté:
from app.models.models import Base

Base.metadata.create_all(bind=engine)

app = FastAPI(title="NeoCare Health API", version="1.0.0")

# --- CONFIGURACIÓN CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Accede explícitamente a la variable 'router' definida en cada archivo
app.include_router(users.router)
app.include_router(cards.router)
app.include_router(lists.router)
app.include_router(auth.router)

@app.get("/")
def read_root():
    return {"status": "ok", "message": "API operativa"}