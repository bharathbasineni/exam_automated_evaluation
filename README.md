# exam_automated_evaluation

Exam Evaluation Engine - Distributed Online Examination and Automated Evaluation System built on Service-Oriented Architecture (SOA).

## Architecture Overview

- **Backend**: Spring Boot microservices
  - **Eureka Server** (Port 8761): Service discovery and registry
  - **API Gateway** (Port 8080): Unified routing and security entry point
  - **Auth Service** (Port 8081): User registration, JWT issuance, authentication
  - **Exam Service** (Port 8082): Exams, questions, and schedules management
  - **Submission Service** (Port 8083): Exam submission processing
  - **Evaluation Service** (Port 8084): Automated grading and evaluation engine
- **Frontend**: React + Vite single page application with modern UI ,
