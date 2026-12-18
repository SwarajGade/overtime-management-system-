# SANGHI Enterprise Workspace — Project Reference

**As of:** 17 December 2026  
**Repository:** `overtime-management-system`  
**Purpose:** One login and one application launcher for SANGHI's internal business applications. This document describes the current local source, not a production sign-off.

## 1. Product map

| Launcher name | Current state | What it does today |
| --- | --- | --- |
| OTMS | Active | Employees, departments, assignments, overtime requests, approval stages, verification, dashboard, reports, Excel export. |
| osTicket | External integration | Two permission-controlled links: Agent Login and Create Ticket. The ticket system itself is external. |
| Out Pass | Active, software flow in development | Pass types, checkpoints, issuing, approval, security check, gate OUT/IN, live counts, movement report and Excel export. See limitations below. |
| Performance Reports | Placeholder | Separate Costing and Employee Performance entry points and permissions. Measures and calculations have not been specified or implemented. |
| Order, CAD/CAM, Stone Tickets, Daily Productivity, PPC, Metal Outstanding, Audit trail | Upcoming | Launcher cards and icons only. Their business workflows are not implemented. |

The names above are the existing application names. Application Management controls descriptions, icons, route/URL, display order, availability, and required permissions. The frontend icon choices are in `otms-frontend/src/features/applications/config/applications.ts`; the application records and access rules are stored in PostgreSQL.

## 2. Architecture

```text
Browser (React + TypeScript + Vite + MUI)
   │ authenticated /api/v1 requests
   ▼
Spring Boot 4 / Java 21
   ├─ authentication, roles, permissions, application registry, audit
   ├─ employee, department, shift and assignment data
   ├─ overtime requests, approvals, verification, reports
   └─ outpass types, checkpoints, requests, events, reports
   │
   ▼
PostgreSQL (schema managed by Liquibase)
```

The frontend is `otms-frontend`; the backend is `otms-backend`. The backend API prefix is `/api/v1`. Liquibase includes changesets 001–039 in `otms-backend/src/main/resources/db/changelog/db.changelog-master.yaml`. Do not edit an applied changeset; add the next numbered migration.

Frontend navigation is defined in `otms-frontend/src/app/router.tsx` and the feature navigation files. Backend route authorization is in `otms-backend/src/main/java/com/otms/sanghi/security/SecurityConfig.java`, with method-level checks on controllers. The frontend visibility checks are a convenience; the backend makes the access decision.

## 3. Identity and access

- Users authenticate through the existing login and JWT flow. User accounts are separate from employee records. A new account needs a username, full name, and temporary password; no employee record is required. Existing employee links remain as legacy data.
- Super Admin can assign active permissions directly to an individual user from User Management. Permissions are grouped by application/module. Existing role grants remain for legacy accounts and platform administration. A newly created permission still requires a backend action to enforce it before it controls new functionality.
- Supervisor, Production Manager, General Manager, and similar titles are business designations. The target access model grants each user individual action rights such as view, create, update, approve, and verify. Legacy OT controllers and services still contain role checks; those must be converted before individual rights alone control every OT action.
- An **active Super Admin role receives every active permission automatically** in both the access snapshot and backend principal. No manual grant is needed when a permission is added. Other accounts can receive individual permissions.
- The application launcher shows an application when its required permission is granted. osTicket and Performance Reports each have two distinct permissions so the two choices can be shown separately.
- Out Pass actions also check the user's assigned department or employee. Admin and Super Admin have global scope; a department assignment or supervisor/employee mapping supplies narrower scope for other users.
- Platform audit logs record central administration actions. Out Pass has its own request event history. The dedicated Out Pass audit screen remains a future item.

Relevant source: `otms-backend/src/main/java/com/otms/sanghi/security/AccessService.java`, `CustomUserDetailsService.java`, and `otms-frontend/src/features/auth/hooks/useAccess.ts`.

## 4. Employee and overtime management

### Employee foundation

Departments, employees, shifts, user links, and supervisor/department assignments are shared across the workspace. The Out Pass feature reuses these records. Employee import and export are available in Employee Management. A supervisor cannot assign themselves as their own employee.

### OT workflow

1. An authorized supervisor creates an overtime request for a work date and department, selecting assigned employees.
2. The request can carry common OT timings and individual employee timing overrides. **Overtime reason** is required.
3. The configured production, general manager, and management approval stages approve or reject the request according to their permissions and scope.
4. Admin or Super Admin verifies completed hours. Verification can import attendance Excel containing employee code, employee name, login, and logout; the server matches employees and calculates the completed overlap.
5. Verified OT earnings use **monthly salary ÷ 208 × completed OT hours**. Reports and dashboard use stored request/approval/verification data.

Key frontend routes: `/dashboard`, `/reports`, overtime request/editor pages, approval pages, and `/approvals/verification`. Key backend packages: `com.otms.overtime`, `com.otms.approval`, `com.otms.dashboard`, `com.otms.report`.

## 5. Out Pass management

The current software flow follows the paper slips shown by security: a permission slip for Half Day/Lunch/Outside and a Gold/Stones Outside Pass. Their photographed names and signatures are **reference material**, not hardcoded authorizer accounts. Pass categories, colours, movement type, duration, and whether approval, checking, return, and reason are required are configured in Pass Type Management.

### Current software path

1. **Configure:** Admin/Super Admin adds pass types and active checking/gate locations. Checkpoint types are checking centre, internal gate, exit gate, entry gate, or combined entry/exit gate.
2. **Issue:** An authorized user selects an active employee, pass type, allowed minutes, and reason. The server snapshots the pass type policy and issues a random pass number. A printable slip has a QR containing the pass number; the same value supports manual lookup.
3. **Approve:** A required approval moves the pass from `PENDING_APPROVAL` to `APPROVED`; rejection closes it. The current implementation has **one approval decision**, scoped by permission and department. The issuer cannot approve their own pass unless they have global Admin/Super Admin scope.
4. **Security check:** If required, the checking-centre operator selects an active checking location and records clearance or a rejection reason. The physical inspection remains necessary.
5. **Gate OUT:** The operator selects an active gate of the correct type and confirms OUT. A return-required pass becomes `EXITED`; a one-way pass becomes `COMPLETED` without inventing an IN time. Expected return is OUT time plus allowed minutes when both apply.
6. **Gate IN:** An `EXITED` pass can be returned at an applicable active entry/combined gate. The server records IN and closes the pass. Late return is allowed. Duplicate or out-of-sequence actions return a conflict.
7. **Review:** Dashboard counts, request history, currently outside, and the movement report are available. The report defaults to the last 15 OUT dates, supports employee code/date filters, and exports the authorized rows to Excel.

The backend stores server timestamps and an event for issue, decision, check, movement, and cancellation. The displayed actual duration is IN minus OUT; overdue minutes are calculated from the expected return time. Request list and export use department/employee scope.

**Current Out Pass limitations:** named authorizer lists, multiple ordered approval steps, department-specific rule overrides, pass validity/expiry and overlap policies, corrections/extensions, camera scanning, thermal print layouts, and hardware/LAN validation still need work or business confirmation. The QR currently encodes the random pass number; a separate revocable QR token has not been implemented. Reports cover the core movement fields and Excel export, but the full policy/authority analysis requested in the roadmap is still pending. Do not treat this as a production sign-off.

Out Pass frontend routes: `/outpass/dashboard`, `/outpass/types`, `/outpass/checkpoints`, `/outpass/create`, `/outpass/requests`, `/outpass/approvals`, `/outpass/verification`, `/outpass/gate`, `/outpass/outside`, `/outpass/reports`. Backend resources are under `/api/v1/outpass`. The source is in `otms-frontend/src/features/outpass` and `otms-backend/src/main/java/com/otms/outpass`.

## 6. Other integrations and upcoming work

- **osTicket:** `VITE_OSTICKET_BASE_URL` supplies the external base URL. Agent Login opens `/scp/login.php`; Create Ticket opens `/login.php`. The permissions are `OSTICKET_AGENT_LOGIN` and `OSTICKET_CREATE_TICKET`.
- **Performance Reports:** `PERFORMANCE_COSTING` and `PERFORMANCE_EMPLOYEE` control separate pages. Those pages explicitly say their measures are under development. The user requested that costing basis and employee performance measures be deferred.
- **Other upcoming launcher cards:** these have icon and availability configuration, without transactional APIs or business pages.

## 7. Local setup and verification

Use Java 21, Maven, Node/npm, and PostgreSQL. Configure `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, and a strong Base64 `APP_JWT_SECRET` in the environment. The intranet profile requires these environment values; do not put live secrets in source. For a first database only, the optional bootstrap Super Admin environment variables are described in `README.md`.

The default development configuration contains local fallback values. They are for local development only; use the intranet profile and environment-provided secrets for a deployed server.

```powershell
cd otms-backend
.\mvnw.cmd spring-boot:run

cd ..\otms-frontend
npm ci
npm run dev
```

The development backend defaults to port 8082; Vite serves the frontend locally and proxies API calls. For a same-origin intranet deployment, serve the frontend build and forward `/api/*` to the backend. Use the `intranet` Spring profile, trusted internal HTTPS for browser camera access, restricted LAN/Wi-Fi access, PostgreSQL backup, and tested restart/restore procedures before rollout.

Useful verification commands:

```powershell
cd otms-backend
.\mvnw.cmd test

cd ..\otms-frontend
npm run build
npm run lint
```

The backend integration tests use embedded PostgreSQL and may need a local environment that permits it to launch. Focused tests include `OvertimeWorkflowTests`, `CentralAccessTests`, `OutpassTypeTests`, and `OutpassFlowTests`. A successful compile or focused test is not a substitute for full regression and user acceptance testing.

## 8. Decisions to record before production

### Designations and employee work types supplied on 18 December 2026

The confirmed working list separates **business designation** from **employee work type**. Neither is an access role; application rights remain assigned to user accounts. This list is a project reference, not a seeded master list.

| Group | Entries supplied by the requirement team |
| --- | --- |
| Production hierarchy | Cell owner, Supervisor, Main Kariger, Sub Kariger. |
| Department/work area | Stone, Casting, Wax, Wax Setting, CAD. |
| Corporate/office | Designers, Sales, OPD, Accounts, HR, Admin (MIS), Inventory, Security. |
| Management | GM, AGM, PM, Management, CFO, Managers, Sr Manager, Dept Manager. |
| Kariger/work processes | Ghat, Tzeira, Buffing, Teans, Bandini, Stone, Stone Entry, Stone Sorting, Stone Minusing. |

The employee record has a free-text `designation` field and an optional `workType` field selected from the confirmed process list. It also stores Main Kariger status and the linked Main Kariger where applicable. Work type is currently one value per employee; a separate editable work-type master and multiple work types per employee are not implemented.

1. Out Pass pass names/colours, allowed durations, shifts/breaks, validity windows, overlap rules, and return requirements.
2. Authorizers by designation and department; whether a step needs any one or all eligible approvers; whether department rules replace general rules.
3. Actual checking centre and gate names, operator assignments, unavailable-gate fallback, and the gold/stone material-check procedure.
4. Printed slip fields, printer model/paper size, company-owned scanner/tablet models, internal HTTPS, and offline/manual reconciliation procedure.
5. Report retention, correction authority, and employee movement data access.
6. Costing basis and employee performance measures for Performance Reports.

## 9. Change discipline

Preserve the current application names and existing mail functionality. Keep all modules in the same frontend/backend/database; reuse employee and access records. Add Liquibase changesets for schema changes. Do not reset or overwrite the current uncommitted work. Run relevant backend tests, frontend build, and lint after changes; report any remaining limitations explicitly.
