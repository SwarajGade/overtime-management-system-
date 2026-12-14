# Overtime Management System

## Local development

OTMS uses a Spring Boot backend, PostgreSQL, and a Vite frontend. Configure a local PostgreSQL database before starting the backend. Spring accepts datasource overrides through `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD`. Liquibase applies migrations to that database on startup.

The backend defaults to port 8082. To use the frontend development proxy, start the backend on port 8081 from `otms-backend` with Java 21.

```powershell
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.arguments=--server.port=8081"
```

From `otms-frontend`, install dependencies and start the frontend.

```powershell
npm ci
npm run dev
```

Open [OTMS](http://localhost:5173). The development server forwards `/api` requests to the local backend. For a separately hosted frontend, set `VITE_API_BASE_URL` to the backend URL including `/api/v1` before building, and configure the backend to allow the frontend origin.
