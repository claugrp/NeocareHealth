from sqlalchemy import text
from app.db.database import engine

print("Conectando a la base de datos usando las credenciales de FastAPI...")

try:
    with engine.connect() as conn:
        # Ejecutamos las instrucciones SQL directamente
        conn.execute(text("ALTER TABLE cards ADD COLUMN priority VARCHAR DEFAULT 'Normal';"))
        conn.execute(text("ALTER TABLE cards ADD COLUMN tags VARCHAR DEFAULT '';"))
        conn.commit()
        
    print("✅ ¡Éxito! Las columnas 'priority' y 'tags' se han añadido a tu tabla.")
except Exception as e:
    print("❌ Ups, algo falló (quizás las columnas ya existen):")
    print(e)