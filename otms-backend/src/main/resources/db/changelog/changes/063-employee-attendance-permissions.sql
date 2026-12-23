--liquibase formatted sql

--changeset otms:063-employee-attendance-permissions

-- Register employee attendance permissions.

INSERT INTO permissions (
    code,
    name,
    description,
    module_code
)
VALUES
(
    'EMPLOYEE_ATTENDANCE_VIEW',
    'View employee attendance',
    'View employee attendance records',
    'MASTER'
),
(
    'EMPLOYEE_ATTENDANCE_UPDATE',
    'Update employee attendance',
    'Update and correct employee attendance records',
    'MASTER'
),
(
    'EMPLOYEE_ATTENDANCE_EXPORT',
    'Export employee attendance',
    'Export employee attendance records',
    'MASTER'
)
ON CONFLICT (code) DO NOTHING;


-- Grant employee attendance permissions to SUPER_ADMIN.

INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT
    r.id,
    p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'SUPER_ADMIN'
  AND p.code IN (
      'EMPLOYEE_ATTENDANCE_VIEW',
      'EMPLOYEE_ATTENDANCE_UPDATE',
      'EMPLOYEE_ATTENDANCE_EXPORT'
  )
ON CONFLICT DO NOTHING;