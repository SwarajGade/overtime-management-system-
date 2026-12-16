# Overtime Management System

## Local development

OTMS uses a Spring Boot backend, PostgreSQL, and a Vite frontend. Configure a local PostgreSQL database before starting the backend. Liquibase applies migrations on startup. Set `OTMS_DB_PASSWORD` and a Base64-encoded random `OTMS_JWT_SECRET` (at least 32 decoded bytes) in the server environment. Do not store these values in source files. `OTMS_DB_URL` and `OTMS_DB_USERNAME` can override the local defaults.

The backend defaults to port 8080. Set `OTMS_SERVER_PORT` to use another port. The `intranet` profile defaults to port 8081 and binds to all interfaces. Set `OTMS_CORS_ALLOWED_ORIGINS` to a comma-separated list of trusted frontend origins, especially for intranet access. From `otms-backend`, start the backend with Java 21.

For new access-control development, use the existing PostgreSQL database named `developmentovertime` through the `development` profile. This profile targets `localhost:5432/developmentovertime` by default and does not change the normal or intranet database settings. Set `OTMS_DB_PASSWORD` and `OTMS_JWT_SECRET` in your local environment before starting it.

```powershell
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=development"
```

```powershell
.\mvnw.cmd spring-boot:run
```

From `otms-frontend`, install dependencies and start the frontend.

```powershell
npm ci
npm run dev
```

Open [OTMS](http://localhost:5173). The development server forwards `/api` requests to the local backend on port 8080. Set `VITE_API_PROXY_TARGET` if the backend uses another port; `VITE_DEV_PORT` changes the Vite port. For a separately hosted frontend, set `VITE_API_BASE_URL` to the backend URL including `/api/v1` before building, and configure the backend to allow the frontend origin.
