--liquibase formatted sql
--changeset otms:048-approval-scopes
INSERT INTO permissions (code, name, description, module_code) VALUES
('OT_GENERAL_MANAGER_SCOPE_ALL', 'Global general manager approval scope', 'Allows general manager approval access across departments only', 'OVERTIME_MANAGEMENT'),
('OT_MANAGEMENT_SCOPE_ALL', 'Global management approval scope', 'Allows final approval access across departments only', 'OVERTIME_MANAGEMENT');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE (p.code = 'OT_GENERAL_MANAGER_SCOPE_ALL' AND r.code IN ('GENERAL_MANAGER', 'ADMIN', 'SUPER_ADMIN'))
   OR (p.code = 'OT_MANAGEMENT_SCOPE_ALL' AND r.code IN ('MANAGEMENT', 'ADMIN', 'SUPER_ADMIN'))
ON CONFLICT DO NOTHING;

--rollback DELETE FROM role_permissions WHERE permission_id IN (SELECT id FROM permissions WHERE code IN ('OT_GENERAL_MANAGER_SCOPE_ALL', 'OT_MANAGEMENT_SCOPE_ALL'));
--rollback DELETE FROM permissions WHERE code IN ('OT_GENERAL_MANAGER_SCOPE_ALL', 'OT_MANAGEMENT_SCOPE_ALL');
