--liquibase formatted sql

--changeset otms:079-performance-department-scope

-- This permission broadens performance reads to the user's assigned departments.
-- It does not grant the summary/employee feature permission or global workforce access.
-- No automatic role assignment: grant explicitly through Dynamic Access Management.
INSERT INTO permissions (code, name, description, module_code, active)
VALUES (
    'PERFORMANCE_DEPARTMENT_SCOPE',
    'Performance - assigned departments scope',
    'Allows authorized performance reports to include employees in assigned departments rather than only assigned employees',
    'PERFORMANCE_REPORTS',
    TRUE
)
ON CONFLICT (code) DO NOTHING;
