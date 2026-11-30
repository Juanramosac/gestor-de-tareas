# Gestor de tareas JR

Aplicación **full-stack** para organizar tareas en un tablero (PENDIENTE, EN PROGRESO, REVISIÓN, HECHO).

- **Frontend:** HTML, CSS (Bootstrap 5) y JavaScript Vanilla con `fetch`.
- **Backend:** API REST con Spring Boot 4 (Java 21), Spring Security y JWT.
- **Base de datos:** MySQL en local; en producción, TiDB Cloud Starter (gratis y compatible con MySQL).
- **Despliegue:** SnapDeploy, plan gratuito (un contenedor para el backend y otro para el frontend).

## URL del proyecto

- **App (frontend):** https://gestor-tareas-a123d.containers.snapdeploy.app
- **API (backend):** https://gestor-tareas-api-a123d.containers.snapdeploy.app

> Plan gratuito: si nadie la usa en ~15 minutos, la app se duerme. La primera visita tarda alrededor de **1 minuto** en despertar; después va normal.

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
├── Dockerfile          ← imagen del FRONTEND (nginx sirve los HTML/CSS/JS)
└── backend/            ← API REST con Spring Boot
    ├── Dockerfile      ← imagen del BACKEND (Maven compila, Java ejecuta)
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

## Despliegue (todo gratis)

```
Navegador ──▶ Frontend (SnapDeploy, nginx) ──fetch + JWT──▶ Backend (SnapDeploy, Spring Boot) ──TLS──▶ TiDB Cloud
```

### 1. Base de datos: TiDB Cloud Starter
SnapDeploy no incluye base de datos en su plan gratis, así que usamos **TiDB Cloud Starter** (gratis, sin tarjeta y **compatible con MySQL**: el código Java no cambia).
- Instancia *Starter* en AWS `us-east-1`, límite de gasto **$0**.
- Botón **Connect → Java** para ver host, puerto (`4000`) y usuario (lleva un prefijo, ej. `xxxx.root`). **Generate Password** muestra la contraseña una sola vez.
- URL JDBC (TLS obligatorio):
  ```
  jdbc:mysql://<host>:4000/task_planner_db?createDatabaseIfNotExist=true&sslMode=VERIFY_IDENTITY&serverTimezone=UTC
  ```

### 2. Backend → contenedor `gestor-tareas-api`
- **Deploy from GitHub →** este repositorio, rama **`main`**, Advanced Options → **Root Directory: `backend`**. Tamaño *Small* (gratis).
- En la pantalla *Database* elegir **"I'm using an external / hosted MySQL"** (no crear el complemento: es de pago).
- Variables de entorno (SnapDeploy las rellena con los ejemplos de `.env.example`: hay que **cambiarlas**):

| Variable | Valor |
|---|---|
| `SPRING_DATASOURCE_URL` | la URL JDBC de TiDB (arriba) |
| `SPRING_DATASOURCE_USERNAME` | usuario de TiDB (`xxxx.root`) |
| `SPRING_DATASOURCE_PASSWORD` | contraseña de TiDB |
| `JWT_SECRET` | texto aleatorio de 48 caracteres, **distinto** al de tu PC |
| `CORS_ALLOWED_ORIGINS` y `APP_CORS_ALLOWED_ORIGINS` | URL del frontend |
| `SHOW_SQL` | `false` |

- Prueba: `https://<url-del-backend>/api/tasks` responde **401** (vivo y protegido).

### 3. Frontend → contenedor `gestor-tareas`
- SnapDeploy permite **un contenedor por rama**, así que el frontend se despliega desde la rama **`frontend`** (mismo código que `main`). Root Directory vacío: usa el `Dockerfile` de la raíz (nginx, puerto 80).
- `js/api.js` ya tiene la URL del backend en `PRODUCTION_API_URL`.
- Para publicar cambios del frontend: `git push origin main:frontend` y luego **Redeploy** en SnapDeploy.

> **Notas del plan gratis:** 5 despliegues cada 12 h (los fallidos cuentan), por eso "Auto Deploy on Push" está desactivado; 100 horas de contenedor encendido al mes; se duermen tras ~15 min sin visitas.
>
> **Por qué el `Dockerfile` del backend usa la imagen `maven` y no `./mvnw`:** SnapDeploy construye para procesadores ARM y ahí el wrapper falla al descomprimir Maven (`failed to untar`).
