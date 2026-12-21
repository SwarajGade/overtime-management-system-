--liquibase formatted sql
--changeset otms:050-super-admin-report-export
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code = 'SUPER_ADMIN' AND p.code = 'OT_REPORT_EXPORT'
ON CONFLICT DO NOTHING;

--rollback DELETE FROM role_permissions WHERE role_id = (SELECT id FROM roles WHERE code = 'SUPER_ADMIN') AND permission_id = (SELECT id FROM permissions WHERE code = 'OT_REPORT_EXPORT');
