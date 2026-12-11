# syntax=docker/dockerfile:1

# Single multi-module build. Select the service with --build-arg MODULE=<module>.
ARG MODULE
ARG PORT=8080

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
ARG MODULE
COPY . .
RUN --mount=type=cache,target=/root/.m2 \
    mvn -q -B -pl "${MODULE}" -am -DskipTests \
    -Dmaven.wagon.http.retryHandler.count=5 \
    -Dmaven.wagon.httpconnectionManager.ttlSeconds=120 \
    package

FROM eclipse-temurin:21-jre
WORKDIR /app
ARG MODULE
ARG PORT
RUN groupadd --system app \
    && useradd --system --gid app --home-dir /app --shell /usr/sbin/nologin app
COPY --from=build --chown=app:app "/app/${MODULE}/target/*.jar" app.jar
USER app
EXPOSE ${PORT}
ENTRYPOINT ["java", "-jar", "app.jar"]
