# Gestor de tareas JR

Aplicación **full-stack** para organizar tareas en un tablero (PENDIENTE, EN PROGRESO, REVISIÓN, HECHO).

- **Frontend:** HTML, CSS (Bootstrap 5) y JavaScript Vanilla con `fetch`.
- **Backend:** API REST con Spring Boot 4 (Java 21), Spring Security y JWT.
- **Base de datos:** MySQL.
- **Despliegue:** SnapDeploy (un contenedor para el backend y otro para el frontend).

Cada usuario se registra, inicia sesión y ve **solo sus propias tareas**.

## Estructura

```
gestor-de-tareas/
├── index.html, login.html, register.html   ← páginas del frontend
├── css/styles.css
├── js/
│   ├── api.js          ← TODAS las llamadas fetch al backend + sesión (token)
│   ├── taskManager.js  ← modelo de tareas y render del tablero
│   ├── validation.js   ← validación del formulario de tareas
│   ├── index.js        ← lógica del tablero
│   ├── login.js / register.js
├── tests/              ← pruebas del frontend (Mocha + Chai, abrir tests/tests.html)
└── backend/            ← API REST con Spring Boot
    ├── Dockerfile
    ├── .env.example    ← plantilla de variables locales
    └── src/main/java/com/jr/gestortareas/
        ├── config/      SecurityConfig, CorsConfig
        ├── controller/  AuthController, TaskController
        ├── dto/         RegisterRequest, LoginRequest, AuthResponse, UsuarioResponse
        ├── exception/   GlobalExceptionHandler y errores propios
        ├── model/       Task, Usuario, Rol
        ├── repository/  TaskRepository, UsuarioRepository
        ├── security/    JwtUtil, JwtAuthFilter, CustomUserDetailsService
        └── service/     AuthService, TaskService
```

## Endpoints de la API

| Método | Ruta | Token | Qué hace | Respuestas |
|---|---|---|---|---|
| POST | `/api/auth/register` | No | Crea un usuario y devuelve `{ token, usuario }` | 201, 400, 409 |
| POST | `/api/auth/login` | No | Valida credenciales y devuelve `{ token, usuario }` | 200, 400, 401 |
| GET | `/api/auth/me` | Sí | Datos del usuario del token (desde la BD) | 200, 401 |
| GET | `/api/tasks` | Sí | Tareas del usuario | 200, 401 |
| GET | `/api/tasks/{id}` | Sí | Una tarea | 200, 401, 404 |
| POST | `/api/tasks` | Sí | Crea una tarea | 201, 400, 401 |
| PUT | `/api/tasks/{id}` | Sí | Actualiza una tarea | 200, 400, 401, 404 |
| DELETE | `/api/tasks/{id}` | Sí | Elimina una tarea | 204, 401, 404 |

Las rutas con token necesitan el header `Authorization: Bearer <token>`.

## Cómo correrlo en tu PC

**Requisitos:** Java 21 y MySQL 8 encendido. No hace falta instalar Maven (se usa `mvnw`).

1. Copia la plantilla de variables y complétala (contraseña de MySQL y una clave JWT de 32+ caracteres):
   ```powershell
   cd backend
   Copy-Item .env.example .env
   notepad .env
   ```
2. Arranca el backend (crea la base `task_planner_db` y las tablas solo):
   ```powershell
   .\mvnw.cmd spring-boot:run
   ```
3. Abre `index.html` con **Live Server** (puerto 5500). Regístrate y empieza a crear tareas.
4. Pruebas: `.\mvnw.cmd test` (backend) y `tests/tests.html` en el navegador (frontend).

## Despliegue en SnapDeploy

Se crean **dos contenedores** desde este mismo repositorio de GitHub, más el complemento MySQL.

### 1. Base de datos
En el panel de SnapDeploy agrega el complemento **MySQL** y anota su host, puerto, base, usuario y contraseña.

### 2. Backend
- **New container → GitHub →** este repositorio, rama `main`, **Root directory: `backend`** (usa el `Dockerfile` de esa carpeta).
- Variables de entorno:

| Variable | Valor |
|---|---|
| `SPRING_DATASOURCE_URL` | `jdbc:mysql://<host>:<puerto>/<base>?useSSL=true&serverTimezone=UTC` (si el complemento no la crea solo) |
| `SPRING_DATASOURCE_USERNAME` | usuario del complemento MySQL |
| `SPRING_DATASOURCE_PASSWORD` | contraseña del complemento MySQL |
| `JWT_SECRET` | texto aleatorio de 32+ caracteres (distinto al de tu PC) |
| `CORS_ALLOWED_ORIGINS` | URL pública del frontend, ej. `https://gestor-tareas-front.snapdeploy.app` |
| `JAVA_OPTS` | `-XX:MaxRAMPercentage=60 -XX:+UseSerialGC -Xss512k` (ya viene en el Dockerfile) |

- Prueba: `https://<url-del-backend>/api/tasks` debe responder **401** (está vivo y protegido).

### 3. Frontend
- **New container → GitHub →** este repositorio, rama `main`, **Root directory: vacío** (la raíz, donde está `index.html`). SnapDeploy lo detecta como sitio estático.
- Antes, pon la URL del backend en `js/api.js`:
  ```js
  const PRODUCTION_API_URL = 'https://<url-del-backend>';
  ```
- Copia la URL pública del frontend en `CORS_ALLOWED_ORIGINS` del backend.

> En el plan gratuito los contenedores se duermen tras ~15 min sin visitas y tardan ~1 min en despertar. La primera carga puede ser lenta: el tablero muestra "Cargando tus tareas...".

## URL del proyecto

- Frontend: _pendiente de despliegue_
- Backend: _pendiente de despliegue_
