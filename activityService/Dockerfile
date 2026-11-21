FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY ./mvnw ./
COPY .mvn .mvn
COPY pom.xml ./
COPY src ./src
RUN ./mvnw clean package -DskipTests -B

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*-exec.jar app.jar
EXPOSE 8082
ENTRYPOINT ["java", "-jar", "app.jar"]
