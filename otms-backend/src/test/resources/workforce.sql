-- These accounts use signed test tokens. Login and password tests create their own accounts.
INSERT INTO users (id, username, password_hash, full_name) VALUES
    (101, 'qa-admin', 'unused', 'QA Admin'),
    (102, 'qa-supervisor', 'unused', 'QA Supervisor'),
    (103, 'qa-production', 'unused', 'QA Production'),
    (104, 'qa-management', 'unused', 'QA Management'),
    (105, 'qa-other-supervisor', 'unused', 'Other Supervisor'),
    (106, 'qa-other-production', 'unused', 'Other Production'),
    (107, 'qa-general-manager', 'unused', 'QA General Manager');

-- Assign dynamic roles to integration test accounts
INSERT INTO user_roles (
    user_id, role_id
)
SELECT
    u.id, r.id
FROM users u
JOIN roles r
    ON r.code = CASE u.id
        WHEN 101 THEN 'ADMIN' WHEN 102 THEN 'SUPERVISOR'
        WHEN 103 THEN 'PRODUCTION_MANAGER' WHEN 104 THEN 'MANAGEMENT'
        WHEN 105 THEN 'SUPERVISOR' WHEN 106 THEN 'PRODUCTION_MANAGER'
        WHEN 107 THEN 'GENERAL_MANAGER' END
WHERE u.id IN (
    101,102,103,104,
    105,106,107
)
ON CONFLICT (user_id, role_id)
DO NOTHING;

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
