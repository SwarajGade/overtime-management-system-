# OTMS backend deployment

The default Spring Boot configuration continues to use local PostgreSQL and bind to `127.0.0.1:8081`. Activate the `neon` profile to run against Neon. Liquibase uses the same datasource and applies the existing changelog before Hibernate validates the schema.

## Neon connection

In Neon Console, select organization `org-super-river-83841018` and project `quiet-sunset-03992968`. Open **Connect**, select the intended branch, database, and role, and turn off connection pooling. The role needs permission to create and alter objects in the target schema for Liquibase.

Set these values in Render or in the ignored local configuration file described below.

| Key | Value |
| --- | --- |
| `OTMS_DB_URL` | `jdbc:postgresql://HOST:5432/DATABASE?sslmode=verify-full` using the direct Neon host and database |
| `OTMS_DB_USER` | Neon role from **Connect** |
| `OTMS_DB_PASSWORD` | Neon role password from **Connect** |
| `OTMS_JWT_SECRET` | Base64-encoded random signing key of at least 32 bytes. Render generates this for a new Blueprint service. |

Keep the role and password out of the JDBC URL. Enter them only in Render's private environment settings or the ignored local file.

## Local verification

Create `otms-backend/otms-neon-local.properties` in your editor. Enter each key from the table as `KEY=value` on its own line. From `otms-backend`, run this after confirming the target branch can receive migrations. A Neon development branch can be used for the first run.

```powershell
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.arguments=--spring.profiles.active=neon --spring.config.import=file:./otms-neon-local.properties"
```

Check `http://127.0.0.1:8081/actuator/health` for `UP`. Check the startup logs for Liquibase's update summary or confirmation that the schema is up to date. In Neon's SQL Editor for the same branch and database, verify the applied changesets with `SELECT id, filename, exectype FROM databasechangelog ORDER BY orderexecuted;`.

## Render

Once the configuration is on the GitHub branch Render will deploy, open **New → Blueprint** in Render and select this repository. Enter the three database values when prompted. For an existing Render service, add the values under **Environment** and set a private `OTMS_JWT_SECRET` there if one has not been generated. The Blueprint targets a Free Docker web service named `otms-backend`. If you already have a service, check its name and plan before syncing the Blueprint.

Deploy after confirming the target Neon branch and database. Check the deploy logs for Liquibase's result and confirm that the service's `/actuator/health` reports `UP`.
