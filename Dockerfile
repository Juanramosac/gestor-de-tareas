# =====================================================================
# Dockerfile del FRONTEND (HTML + CSS + JavaScript)
# ---------------------------------------------------------------------
# El frontend no se "compila": son archivos estáticos. Solo necesitamos
# un servidor web que los entregue al navegador. Usamos nginx, que es
# pequeño y rápido (la imagen alpine pesa unos 20 MB).
#
# El backend tiene SU PROPIO Dockerfile en la carpeta backend/.
# En SnapDeploy:
#   - contenedor "gestor-tareas"     -> Root Directory vacío (este archivo)
#   - contenedor "gestor-tareas-api" -> Root Directory "backend"
# =====================================================================

FROM nginx:1.27-alpine

# Copiamos SOLO lo que necesita el navegador a la carpeta que nginx publica.
# (backend/, tests/ y README.md quedan fuera: no hacen falta en internet)
COPY index.html login.html register.html /usr/share/nginx/html/
COPY css/ /usr/share/nginx/html/css/
COPY js/  /usr/share/nginx/html/js/

# nginx escucha en el puerto 80. SnapDeploy lo detecta con EXPOSE.
EXPOSE 80

# No hace falta CMD: la imagen de nginx ya arranca el servidor sola.
