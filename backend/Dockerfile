# =========================================================================
# Imagen del backend para SnapDeploy (o cualquier hosting de contenedores)
# Dos etapas: 1) compilar con el JDK + Maven, 2) ejecutar solo con el JRE.
# La imagen final no lleva código fuente ni Maven: es más ligera.
# =========================================================================

# ---------- Etapa 1: compilar ----------
# Usamos la imagen OFICIAL de Maven (ya trae Maven + JDK 21 instalados).
# ¿Por qué no ./mvnw como en tu PC? SnapDeploy construye para procesadores
# ARM y ahí el wrapper falla al descomprimir Maven ("failed to untar").
# Con Maven ya instalado no hay nada que descomprimir.
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

# Primero solo el pom.xml para descargar dependencias: si no cambias el
# pom.xml, Docker reutiliza esta capa y los builds siguientes son rápidos.
COPY pom.xml ./
RUN mvn -q -B dependency:go-offline

COPY src/ src/
RUN mvn -q -B package -DskipTests

# ---------- Etapa 2: ejecutar ----------
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar

# El contenedor gratis tiene 512 MB: la JVM usa como máximo el 60 % para el
# heap y deja el resto para memoria no-heap. Se puede cambiar con JAVA_OPTS.
ENV JAVA_OPTS="-XX:MaxRAMPercentage=60 -XX:+UseSerialGC -Xss512k"

EXPOSE 8080
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
