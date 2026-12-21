--liquibase formatted sql
--changeset otms:046-workforce-scope-all
INSERT INTO permissions (code, name, description, module_code)
VALUES ('WORKFORCE_SCOPE_ALL', 'Global workforce scope',
        'Allows workforce and assignment access across all departments', 'EMPLOYEE_MANAGEMENT');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code IN ('ADMIN', 'SUPER_ADMIN', 'MANAGEMENT') AND p.code = 'WORKFORCE_SCOPE_ALL'
ON CONFLICT DO NOTHING;

--rollback DELETE FROM role_permissions WHERE permission_id = (SELECT id FROM permissions WHERE code = 'WORKFORCE_SCOPE_ALL');
--rollback DELETE FROM permissions WHERE code = 'WORKFORCE_SCOPE_ALL';
