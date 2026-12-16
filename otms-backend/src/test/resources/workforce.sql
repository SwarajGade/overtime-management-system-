-- These accounts use signed test tokens. Login and password tests create their own accounts.
INSERT INTO users (id, username, password_hash, full_name, role) VALUES
    (101, 'admin', 'unused', 'QA Admin', 'ADMIN'),
    (102, 'qa-supervisor', 'unused', 'QA Supervisor', 'SUPERVISOR'),
    (103, 'qa-production', 'unused', 'QA Production', 'PRODUCTION_MANAGER'),
    (104, 'qa-management', 'unused', 'QA Management', 'MANAGEMENT'),
    (105, 'qa-other-supervisor', 'unused', 'Other Supervisor', 'SUPERVISOR'),
    (106, 'qa-other-production', 'unused', 'Other Production', 'PRODUCTION_MANAGER'),
    (107, 'qa-general-manager', 'unused', 'QA General Manager', 'GENERAL_MANAGER'),
    (108, 'qa-unconfigured', 'unused', 'QA Unconfigured', 'ADMIN');

INSERT INTO departments (id, code, name) VALUES
    (201, 'QA-ASSEMBLY', 'QA Assembly'),
    (202, 'QA-PACKING', 'QA Packing');

INSERT INTO employees (id, employee_code, full_name, department_id, designation, joining_date) VALUES
    (301, 'QA-001', 'QA Employee One', 201, 'Technician', '2026-01-01'),
    (302, 'QA-002', 'QA Employee Two', 201, 'Technician', '2026-01-01'),
    (303, 'QA-003', 'QA Employee Three', 202, 'Technician', '2026-01-01');

INSERT INTO user_departments (user_id, department_id) VALUES
    (102, 201), (103, 201), (105, 202), (106, 202);

INSERT INTO supervisor_employees (supervisor_id, employee_id) VALUES
    (102, 301), (102, 302), (105, 303);

-- Test grants are explicit; designations alone do not authorize API operations.
INSERT INTO user_permissions (user_id, permission_code)
SELECT 101, code FROM (VALUES
    ('OTMS_DASHBOARD_VIEW'), ('OTMS_USERS_VIEW'), ('OTMS_USERS_MANAGE'),
    ('OTMS_DEPARTMENTS_VIEW'), ('OTMS_DEPARTMENTS_MANAGE'),
    ('OTMS_EMPLOYEES_VIEW'), ('OTMS_EMPLOYEES_MANAGE'),
    ('OTMS_ASSIGNMENTS_VIEW'), ('OTMS_ASSIGNMENTS_MANAGE'),
    ('OTMS_ASSIGNED_EMPLOYEES_VIEW'), ('OTMS_OVERTIME_CREATE'),
    ('OTMS_OVERTIME_REQUEST_VIEW'), ('OTMS_OVERTIME_REQUEST_EDIT'),
    ('OTMS_PRODUCTION_APPROVE'), ('OTMS_GENERAL_MANAGER_APPROVE'),
    ('OTMS_FINAL_APPROVE'), ('OTMS_REPORTS_VIEW'), ('OTMS_REPORTS_EXPORT'),
    ('OUTPASS_DASHBOARD_VIEW'), ('OUTPASS_TYPES_VIEW'), ('OUTPASS_TYPES_CREATE'),
    ('OUTPASS_TYPES_EDIT'), ('OUTPASS_TYPES_STATUS')
) permissions(code);

INSERT INTO user_permissions (user_id, permission_code)
SELECT users.id, permissions.code
FROM users CROSS JOIN (VALUES
    ('OTMS_DASHBOARD_VIEW'), ('OTMS_OVERTIME_CREATE'),
    ('OTMS_OVERTIME_REQUEST_VIEW'), ('OTMS_OVERTIME_REQUEST_EDIT'),
    ('OTMS_ASSIGNED_EMPLOYEES_VIEW'), ('OTMS_REPORTS_VIEW'), ('OUTPASS_TYPES_VIEW')
) permissions(code)
WHERE users.id IN (102, 105);

INSERT INTO user_permissions (user_id, permission_code)
SELECT users.id, permissions.code
FROM users CROSS JOIN (VALUES
    ('OTMS_DASHBOARD_VIEW'), ('OTMS_OVERTIME_REQUEST_VIEW'),
    ('OTMS_PRODUCTION_APPROVE'), ('OTMS_ASSIGNED_EMPLOYEES_VIEW'),
    ('OTMS_REPORTS_VIEW')
) permissions(code)
WHERE users.id IN (103, 106);

INSERT INTO user_permissions (user_id, permission_code)
SELECT 104, code FROM (VALUES
    ('OTMS_DASHBOARD_VIEW'), ('OTMS_OVERTIME_REQUEST_VIEW'),
    ('OTMS_FINAL_APPROVE'), ('OTMS_REPORTS_VIEW'), ('OTMS_REPORTS_EXPORT'),
    ('OTMS_DEPARTMENTS_VIEW'), ('OTMS_EMPLOYEES_VIEW'),
    ('OTMS_ASSIGNMENTS_VIEW'), ('OUTPASS_TYPES_VIEW')
) permissions(code);

INSERT INTO user_permissions (user_id, permission_code)
SELECT 107, code FROM (VALUES
    ('OTMS_DASHBOARD_VIEW'), ('OTMS_OVERTIME_REQUEST_VIEW'),
    ('OTMS_GENERAL_MANAGER_APPROVE'), ('OTMS_REPORTS_VIEW')
) permissions(code);
