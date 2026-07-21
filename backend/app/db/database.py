from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base
from sqlalchemy.orm import sessionmaker
import os

# Defino la URL de conexión a la base de datos PostgreSQL.
# Por ahora uso una cadena de conexión directa, más adelante la moveré a un archivo ".env" por seguridad.
# El formato es: "postgresql://usuario:contraseña@servidor/nombre_base_datos"
SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:A32638273a@localhost/nexeus")

# Creo el motor de la base de datos, que es el punto de entrada para SQLAlchemy.
engine = create_engine(SQLALCHEMY_DATABASE_URL)

# Configuro la fábrica de sesiones. 
# Desactivo el autocommit y autoflush para tener control manual sobre cuándo se guardan los datos.
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Inicializo la clase base. 
# Todos los modelos de datos que crearé (Usuarios, Tableros, etc.) heredarán de esta clase.
Base = declarative_base()

# Creo una función generadora para obtener la sesión de la base de datos en las rutas de la API.
def get_db():
    db = SessionLocal()
    try:
        # Entrego la sesión para que se ejecute la consulta.
        yield db
    finally:
        # Me aseguro de cerrar la conexión sin importar si la consulta tuvo éxito o falló.
        db.close()