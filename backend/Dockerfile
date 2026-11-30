# =========================================================================
# Imagen del backend para SnapDeploy (o cualquier hosting de contenedores)
# Dos etapas: 1) compilar con el JDK + Maven wrapper, 2) ejecutar solo con
# el JRE. La imagen final no lleva código fuente ni Maven: es más ligera.
# =========================================================================

# ---------- Etapa 1: compilar ----------
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# Primero solo lo necesario para descargar dependencias: si no cambias el
# pom.xml, Docker reutiliza esta capa y los builds siguientes son rápidos.
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline

COPY src/ src/
RUN ./mvnw -q -B package -DskipTests

# ---------- Etapa 2: ejecutar ----------
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar

# El contenedor gratis tiene 512 MB: la JVM usa como máximo el 60 % para el
# heap y deja el resto para memoria no-heap. Se puede cambiar con JAVA_OPTS.
ENV JAVA_OPTS="-XX:MaxRAMPercentage=60 -XX:+UseSerialGC -Xss512k"

EXPOSE 8080
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
