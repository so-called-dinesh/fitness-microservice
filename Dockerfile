# syntax=docker/dockerfile:1

# Single multi-module build. Select the service with --build-arg MODULE=<module>.
ARG MODULE
ARG PORT=8080

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
ARG MODULE
COPY . .
RUN mvn -q -pl "${MODULE}" -am -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
ARG MODULE
ARG PORT
COPY --from=build "/app/${MODULE}/target/*.jar" app.jar
EXPOSE ${PORT}
ENTRYPOINT ["java", "-jar", "app.jar"]
