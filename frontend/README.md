NeocareHealth - Nexeus Innovation Platform
Descripción del Proyecto

Aplicación web full-stack desarrollada para Nexeus. Implementa un sistema avanzado de gestión de tareas (Kanban) y registro de tiempo enfocado en la productividad clínica y organizativa. El proyecto está construido bajo una arquitectura moderna que separa de forma estricta el frontend del backend, garantizando alta escalabilidad, seguridad de rutas y persistencia robusta de datos.
Arquitectura y Tecnologías

    Frontend: React, Vite, TypeScript. Cliente API modular y componentes reutilizables.

    Backend: Python, FastAPI, SQLAlchemy, Pydantic. Arquitectura basada en inyección de dependencias.

    Base de Datos: PostgreSQL. Configuración relacional con integridad referencial.

    Autenticación: JWT (JSON Web Tokens), contraseñas hasheadas y validación de Google OAuth.

    Infraestructura Cloud: Despliegue en Vercel (Frontend), Render (Backend) y Neon.tech (Base de datos serverless).

Estructura del Repositorio

El proyecto está dividido en dos directorios principales aislados:

    /frontend: Contiene la aplicación de interfaz de usuario, gestión de estado local y enrutamiento protegido.

    /backend: Contiene la lógica de negocio, rutas de la API REST, modelos de base de datos y esquemas de validación de entrada/salida.

Configuración Local y Variables de Entorno
Entorno Backend

    Navegar al directorio /backend.

    Instalar las dependencias del proyecto: pip install -r requirements.txt

    Crear un archivo .env en la raíz del backend que contenga las siguientes variables de configuración:

        DATABASE_URL="postgresql://usuario:password@localhost/nexeus"

        SECRET_KEY="tu_clave_secreta_para_jwt"

        GOOGLE_CLIENT_ID="tu_identificador_oauth_de_google"

    Ejecutar el servidor de desarrollo: uvicorn app.main:app --reload

Entorno Frontend

    Navegar al directorio /frontend.

    Instalar las dependencias de Node: npm install

    Crear un archivo .env en la raíz del frontend con la siguiente variable:

        VITE_API_URL="http://localhost:8000"

    Iniciar el servidor local: npm run dev

Notas Técnicas y Lógica Central
Estrategia de Ordenación de Tarjetas

El sistema mantiene el orden persistente de las tarjetas dentro del tablero Kanban mediante el cálculo de índices posicionales en la base de datos PostgreSQL. Al ejecutar un evento "Drag and Drop" en el frontend, se envía el nuevo índice y la columna de destino al backend. FastAPI valida la propiedad del recurso y ejecuta una transacción que recalcula los índices de las tarjetas adyacentes, garantizando una reordenación sin colisiones que persiste tras refrescar el navegador.
Lógica de Cálculo de Informes Semanales

La vista "Mis Horas" genera agregaciones dinámicas filtrando los registros de trabajo mediante el ID del usuario autenticado (extraído del token JWT) y el rango de fechas de la semana en curso. El backend realiza operaciones de suma (SUM) agrupadas por día y por tarjeta de tarea, devolviendo una estructura JSON validada por Pydantic que el frontend renderiza. Los estados vacíos se manejan explícitamente tanto a nivel de API como de interfaz visual.
Exportación CSV

El módulo de informes incluye un endpoint dedicado que transforma la estructura de datos semanal en formato de texto delimitado por comas. El backend genera el archivo al vuelo y configura las cabeceras HTTP Content-Disposition para forzar la descarga segura en el cliente.
Mejoras de Productividad Implementadas

    Mejora 1: [INSTRUCCIÓN CLAUDIO: Describe aquí una mejora, por ejemplo: Sistema de atajos de teclado para la creación rápida de tarjetas].

    Mejora 2: [INSTRUCCIÓN CLAUDIO: Describe aquí tu segunda mejora, por ejemplo: Filtros visuales instantáneos por etiqueta o fecha de vencimiento].

    Nota: Estas mejoras están aisladas funcionalmente y no interrumpen los flujos centrales de autenticación, movimiento de tarjetas o registro de tiempo.

Despliegue de Producción (URLs Públicas)

    Frontend Aplicación (Vercel): [https://neocare-health.vercel.app/login]

    Backend API (Render): [https://neocarehealth.onrender.com]

Pruebas y Control de Calidad (QA)

Se ha generado un Registro QA independiente que documenta la ejecución exitosa de pruebas sobre los principales escenarios críticos:

    Validación estricta de endpoints privados (retornando respuestas HTTP 401 estructuradas ante intentos de acceso sin token JWT).

    Protección de rutas de frontend en React Router contra usuarios no autenticados.

    Comprobación de aislamiento de datos: el backend verifica la autoría antes de permitir lectura, edición o borrado de tableros, tarjetas y registros de tiempo.

    Validación de formularios de entrada tanto en el lado del cliente (TypeScript/React) como en el servidor (Pydantic).