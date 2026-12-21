--liquibase formatted sql
--changeset otms:049-report-and-salary-scope
INSERT INTO permissions (code, name, description, module_code) VALUES
('OT_REPORT_SCOPE_ALL', 'Global OT reporting scope', 'Allows dashboard and report data across departments only with the matching operation permission', 'OVERTIME_MANAGEMENT'),
('EMPLOYEE_SALARY_VIEW', 'View employee salary and OT earnings', 'Allows sensitive salary and salary-derived earnings to be shown', 'EMPLOYEE_MANAGEMENT');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE (p.code = 'OT_REPORT_SCOPE_ALL' AND r.code IN ('GENERAL_MANAGER', 'MANAGEMENT'))
   OR (p.code = 'EMPLOYEE_SALARY_VIEW' AND r.code IN ('ADMIN', 'MANAGEMENT', 'SUPER_ADMIN'))
   OR (p.code IN ('OT_VERIFICATION_VIEW', 'OT_VERIFICATION_UPDATE') AND r.code = 'SUPER_ADMIN')
ON CONFLICT DO NOTHING;

--rollback DELETE FROM role_permissions WHERE permission_id IN (SELECT id FROM permissions WHERE code IN ('OT_REPORT_SCOPE_ALL', 'EMPLOYEE_SALARY_VIEW'));
--rollback DELETE FROM role_permissions WHERE role_id = (SELECT id FROM roles WHERE code = 'SUPER_ADMIN') AND permission_id IN (SELECT id FROM permissions WHERE code IN ('OT_VERIFICATION_VIEW', 'OT_VERIFICATION_UPDATE'));
--rollback DELETE FROM permissions WHERE code IN ('OT_REPORT_SCOPE_ALL', 'EMPLOYEE_SALARY_VIEW');
