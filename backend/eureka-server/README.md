# Evaluation Engine — Eureka Discovery Server

## Overview
- **Project:** Evaluation Engine
- **Service:** Eureka Discovery Server (`eureka-server`)
- **Port:** `8761`
- **Dashboard URL:** [http://localhost:8761](http://localhost:8761)

## Purpose
The Eureka Discovery Server acts as the centralized Service Registry for the Evaluation Engine microservices architecture. It enables client-side load balancing, dynamic service registration, and service discovery so microservices can locate and communicate with each other dynamically without hardcoded hostnames or ports.

## Configuration Mode
- **Mode:** Standalone Development Mode
- Configured with `eureka.client.register-with-eureka=false` and `eureka.client.fetch-registry=false` to prevent the server from attempting to register with or replicate registry data from peer discovery servers during local development.

## Future Microservices Registration
Upcoming microservices in the Evaluation Engine project will register with this Eureka Discovery Server upon startup, including:
- Auth Service
- Exam Service
- Submission Service
- Evaluation Service
- API Gateway

*(Note: These services are planned for subsequent implementation steps and do not exist yet. At this stage, the Eureka dashboard will show "No instances currently registered".)*

## How to Build
Ensure Java 25 (or compatible JDK) is installed. From the `backend/eureka-server` directory, run:

```bash
# Using Maven Wrapper (Windows)
.\mvnw.cmd clean package

# Using installed Maven
mvn clean package
```

## How to Run
After building, launch the server using either the Spring Boot Maven plugin or the packaged JAR:

```bash
# Using Maven Wrapper
.\mvnw.cmd spring-boot:run

# Or run the packaged executable JAR
java -jar target/eureka-server-0.0.1-SNAPSHOT.jar
```

Once running, access the web dashboard at:
[http://localhost:8761](http://localhost:8761)
