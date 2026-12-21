--liquibase formatted sql
--changeset otms:047-management-assignment-read-scope
INSERT INTO permissions (code, name, description, module_code)
VALUES ('ASSIGNMENT_SCOPE_ALL_READ', 'Global assignment read scope',
        'Allows reading assignment lists across departments without workforce write scope', 'EMPLOYEE_MANAGEMENT');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code = 'MANAGEMENT' AND p.code = 'ASSIGNMENT_SCOPE_ALL_READ';

DELETE FROM role_permissions
WHERE role_id = (SELECT id FROM roles WHERE code = 'MANAGEMENT')
  AND permission_id = (SELECT id FROM permissions WHERE code = 'WORKFORCE_SCOPE_ALL');

--rollback INSERT INTO role_permissions (role_id, permission_id) SELECT r.id, p.id FROM roles r CROSS JOIN permissions p WHERE r.code = 'MANAGEMENT' AND p.code = 'WORKFORCE_SCOPE_ALL' ON CONFLICT DO NOTHING;
--rollback DELETE FROM role_permissions WHERE permission_id = (SELECT id FROM permissions WHERE code = 'ASSIGNMENT_SCOPE_ALL_READ');
--rollback DELETE FROM permissions WHERE code = 'ASSIGNMENT_SCOPE_ALL_READ';
