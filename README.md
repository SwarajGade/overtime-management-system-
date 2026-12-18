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
<<<<<<< Updated upstream
=======

## First Super Admin account

For a new database only, set `BOOTSTRAP_SUPER_ADMIN_ENABLED=true`, `BOOTSTRAP_SUPER_ADMIN_USERNAME`, and `BOOTSTRAP_SUPER_ADMIN_PASSWORD` before starting the backend. Use a password of at least 12 characters. The account must change that password on first sign-in. Once the account is created, remove the bootstrap password from the server environment and set `BOOTSTRAP_SUPER_ADMIN_ENABLED=false`. Existing accounts are preserved.

User accounts are separate from employee records. Create a user with a username, full name, and temporary password, then assign application permissions to that user. Existing employee links remain for legacy accounts but are not required for new accounts.

## Intranet deployment

Build the backend with `otms-backend\.\mvnw.cmd package` and the frontend with `npm ci` followed by `npm run build` in `otms-frontend`. Use a Windows web server on the LAN to serve `otms-frontend/dist`, forward `/api/*` to the Spring Boot process on port 8082, and serve `index.html` for frontend routes. Keep the server behind the organization's LAN firewall and do not forward its ports to the public internet.

Start Spring Boot with the `intranet` profile and set `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, and `APP_JWT_SECRET` in the service environment. Set `APP_CORS_ALLOWED_ORIGINS` to the exact frontend origin if the frontend and API use different origins. For a same-origin reverse proxy, leave `VITE_API_BASE_URL` unset so the frontend uses `/api/v1`.

Before upgrading, back up PostgreSQL. Liquibase changesets 021–028 add the permission catalog, role permission mapping, application registry, audit log, optional employee link for legacy accounts, platform permissions, the neutral Employee role, and upcoming application visibility. Their rollback comments are in each changeset; reversing them removes recorded assignments, registry entries, audit events, and employee links.
Before rolling back the Employee role, move any users with `users.role = 'EMPLOYEE'` to a supported legacy primary role; otherwise those accounts cannot authenticate correctly after rollback.
>>>>>>> Stashed changes
