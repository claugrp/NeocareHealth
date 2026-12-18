# Neocare Health

Aplicación web para la gestión de tareas y el control de registros en entornos clínicos. El objetivo del proyecto es ofrecer un tablero visual donde el personal pueda organizar tarjetas, medir el tiempo dedicado a cada tarea y mantener un registro claro de los movimientos realizados.

**Demo:** https://neocare-health.vercel.app

## Arquitectura y despliegue

El proyecto separa el servidor (backend) de la interfaz (frontend) para facilitar su mantenimiento:

- **Backend:** Python con FastAPI, desplegado en Render.
- **Frontend:** JavaScript con React, empaquetado con Vite y desplegado en Vercel.
- **Base de datos:** PostgreSQL relacional alojado en Neon.

## Funcionalidades

- **Tablero de tareas interactivo:** tarjetas organizadas en columnas; su posición se calcula con un sistema de números decimales en la base de datos para mantener el orden al arrastrar y soltar sin modificar todas las demás tarjetas.
- **Control de usuarios y accesos:** inicio de sesión protegido con JWT y soporte para inicio de sesión con Google, con roles diferenciados de administrador y médico.
- **Registro de horas de trabajo:** módulo asociado a cada tarjeta para indicar las horas invertidas y la descripción de la tarea realizada.
- **Pantalla de analíticas:** resumen visual mediante gráficos del total de horas acumuladas por tarea.
- **Registro de auditoría:** guarda cada cambio realizado en el tablero tanto en una tabla de la base de datos como en archivos JSON locales organizados por año.
- **Filtros de búsqueda:** filtrado de tarjetas por texto del título, etiquetas o nivel de prioridad.

## Estructura del repositorio

```text
NeocareHealth/
├── backend/
│   ├── app/
│   │   ├── api/            # rutas y controladores de la API
│   │   ├── core/           # configuración de seguridad y encriptación
│   │   ├── crud/           # consultas y persistencia en la base de datos
│   │   ├── db/             # conexión a la base de datos de Neon
│   │   ├── historical_logs/ # archivos JSON con el historial de auditoría
│   │   ├── models/         # tablas y modelos de SQLAlchemy
│   │   ├── schemas/        # validaciones con Pydantic
│   │   └── main.py         # punto de entrada de la API
│   ├── Dockerfile
│   ├── render.yaml
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── components/     # componentes del tablero, auditoría y gráficos
│       └── App.jsx
├── docker-compose.yml
└── README.md
```

## Instalación y ejecución local

1. Clonar el repositorio:

```bash
git clone https://github.com/claugrp/NeocareHealth.git
cd NeocareHealth
```

2. Preparar el entorno del backend:

```bash
cd backend
python -m venv venv
```

Activar el entorno virtual:

- En Windows: `venv\Scripts\activate`
- En macOS/Linux: `source venv/bin/activate`

Instalar las dependencias:

```bash
pip install -r requirements.txt
```

3. Crear un archivo `.env` en la carpeta `backend` con las siguientes variables:

```env
DATABASE_URL=postgresql://usuario:contraseña@host:puerto/basededatos
SECRET_KEY=tu_clave_secreta_larga
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
GOOGLE_CLIENT_ID=tu_id_de_cliente_de_google
```

4. Arrancar el servidor del backend (desde la carpeta `backend`):

```bash
uvicorn app.main:app --reload
```

La API quedará disponible en `http://127.0.0.1:8000` y su documentación interactiva (Swagger) en `http://127.0.0.1:8000/docs`.

5. Preparar y arrancar el frontend (desde la raíz del repositorio, en otra terminal):

```bash
cd frontend
npm install
```

Crear un archivo `.env` en la carpeta `frontend`:

```env
VITE_API_URL=http://127.0.0.1:8000
VITE_GOOGLE_CLIENT_ID=tu_id_de_cliente_de_google
```

Arrancar la interfaz:

```bash
npm run dev
```

La aplicación se abrirá en `http://localhost:5173`.

## Autor

Claudio Grondona Pérez
