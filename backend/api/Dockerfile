FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY pom.xml .
COPY backend backend
RUN mvn -B -pl backend/api -am package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /src/backend/api/target/api-0.1.0-SNAPSHOT.jar app.jar
USER 10001
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=65", "-jar", "app.jar"]
