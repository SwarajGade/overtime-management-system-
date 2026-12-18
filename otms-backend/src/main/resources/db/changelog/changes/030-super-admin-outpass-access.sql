--liquibase formatted sql
--changeset otms:030-super-admin-outpass-access
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code = 'SUPER_ADMIN' AND p.module_code = 'OUTPASS_MANAGEMENT'
ON CONFLICT DO NOTHING;
