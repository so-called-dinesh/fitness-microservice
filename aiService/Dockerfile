FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# First build activityService (aiService depends on it)
COPY activityService/pom.xml activityService/pom.xml
COPY activityService/.mvn activityService/.mvn
COPY activityService/mvnw activityService/mvnw
COPY activityService/src activityService/src
RUN cd activityService && ./mvnw clean install -DskipTests -B

# Then build aiService
COPY aiService/pom.xml aiService/pom.xml
COPY aiService/.mvn aiService/.mvn
COPY aiService/mvnw aiService/mvnw
COPY aiService/src aiService/src
RUN cd aiService && ./mvnw clean package -DskipTests -B

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/aiService/target/*.jar app.jar
EXPOSE 8083
ENTRYPOINT ["java", "-jar", "app.jar"]
