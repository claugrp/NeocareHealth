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
├── app/
│   ├── api/            # rutas y controladores de la API
│   ├── core/           # configuración de seguridad y encriptación
│   ├── crud/           # consultas y persistencia en la base de datos
│   ├── db/             # conexión a la base de datos de Neon
│   ├── models/         # tablas y modelos de SQLAlchemy
│   └── schemas/        # validaciones con Pydantic
├── frontend/
│   └── src/
│       ├── components/ # componentes del tablero, auditoría y gráficos
│       └── App.jsx
├── historical_logs/    # archivos JSON con el historial de auditoría
├── requirements.txt
└── vercel.json
```

## Instalación y ejecución local

1. Clonar el repositorio:

   ```bash
   git clone https://github.com/claugrp/NeocareHealth.git
   cd NeocareHealth
   ```

2. Preparar el entorno del backend:

   ```bash
   python -m venv venv
   .\venv\Scripts\activate
   pip install -r requirements.txt
   ```

3. Iniciar el servidor local:

   ```bash
   uvicorn app.main:app --reload
   ```

4. Preparar y arrancar el frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Rutas principales de la API

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/auth/login` | Autenticación del usuario y generación del token de acceso. |
| `GET` | `/cards/` | Listado de tarjetas ordenadas por su posición decimal. |
| `PUT` | `/cards/{id}` | Actualiza los datos de una tarjeta específica. |
| `DELETE` | `/cards/{id}` | Elimina una tarjeta del tablero. |
| `GET` | `/cards/analytics/hours-summary` | Datos sumados de horas para la gráfica. |
| `GET` | `/cards/analytics/audit-logs` | Historial con las últimas acciones registradas. |
