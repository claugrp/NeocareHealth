Neocare Health - Documentacion del Proyecto

Neocare Health es un proyecto de aplicacion web desarrollado para la gestion de tareas y el control de registros en entornos clinicos. El objetivo principal ha sido crear un tablero visual donde el personal pueda organizar tarjetas, medir el tiempo dedicado a cada tarea y mantener un registro claro de los movimientos realizados.
Arquitectura y Despliegue en la Nube

El proyecto esta construido separando la parte del servidor (backend) y la parte de la interfaz (frontend) para facilitar su mantenimiento.

    Servidor Backend: Desarrollado en Python con el framework FastAPI. Se encuentra desplegado y alojado en la plataforma Render.

    Interfaz Frontend: Desarrollada en JavaScript con React y empaquetada mediante Vite. Se encuentra alojada y desplegada en Vercel.

    Base de Datos: Se utiliza una base de datos relacional PostgreSQL alojada en la nube mediante la plataforma Neon.

Funcionalidades del Sistema

    Tablero de tareas interactivo: Permite organizar tarjetas en diferentes columnas. La posicion de las tarjetas se calcula mediante un sistema de numeros decimales en la base de datos para mantener el orden al arrastrar y soltar sin tener que modificar todas las demas tarjetas.

    Control de usuarios y accesos: Sistema de inicio de sesion con proteccion JWT y soporte para inicio de sesion con Google. Existen roles diferenciados entre administradores y medicos.

    Registro de horas de trabajo: Modulo asociado a cada tarjeta para indicar las horas invertidas y la descripcion de la tarea realizada.

    Pantalla de analiticas: Muestra un resumen visual mediante graficos del total de horas acumuladas por tarea.

    Registro de auditoria: Sistema que guarda cada cambio realizado en el tablero tanto en una tabla de la base de datos como en archivos JSON locales organizados por año.

    Filtros de busqueda: Permite filtrar tarjetas por texto de titulo, por etiquetas creadas o por nivel de prioridad.

Estructura del Repositorio

NeocareHealth/
├── app/
│   ├── api/
│   │   └── rutas y controladores de la API
│   ├── core/
│   │   └── configuracion de seguridad y encriptacion
│   ├── crud/
│   │   └── funciones de consulta y persistencia en la base de datos
│   ├── db/
│   │   └── conexion a la base de datos de Neon
│   ├── models/
│   │   └── tablas y modelos de SQLAlchemy
│   └── schemas/
│       └── validaciones con Pydantic
├── frontend/
│   └── src/
│       ├── components/
│       │   └── componentes del tablero, auditoria y graficos
│       └── App.jsx
├── historical_logs/
│   └── archivos JSON con el historial de auditoria
├── requirements.txt
└── vercel.json
Pasos para la Instalacion y Ejecucion Local

    Clonar el repositorio:
    git clone https://github.com/claugrp/NeocareHealth.git
    cd NeocareHealth

    Preparar el entorno del backend:
    python -m venv venv
    .\venv\Scripts\activate
    pip install -r requirements.txt

    Iniciar el servidor local:
    uvicorn app.main:app --reload

    Preparar el entorno del frontend:
    cd frontend
    npm install
    npm run dev

Rutas Principales de la API (Endpoints)

    POST /auth/login: Autenticacion del usuario y generacion del token de acceso.

    GET /cards/: Recupera el listado de tarjetas ordenadas por su posicion decimal.

    PUT /cards/{id}: Actualiza los datos de una tarjeta especifica.

    DELETE /cards/{id}: Elimina una tarjeta del tablero.

    GET /cards/analytics/hours-summary: Devuelve los datos sumados de horas para la grafica.

    GET /cards/analytics/audit-logs: Devuelve el historial con las ultimas acciones registradas.






