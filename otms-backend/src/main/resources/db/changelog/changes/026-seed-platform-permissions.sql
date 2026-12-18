--liquibase formatted sql
--changeset otms:026-seed-platform-permissions
INSERT INTO permissions (code, name, module_code) VALUES
('APPLICATION_VIEW','View Applications','APPLICATION_MANAGEMENT'),
('APPLICATION_CREATE','Register Applications','APPLICATION_MANAGEMENT'),
('APPLICATION_UPDATE','Update Applications','APPLICATION_MANAGEMENT'),
('AUDIT_VIEW','View Audit Logs','AUDIT_MANAGEMENT');
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code = 'SUPER_ADMIN' AND p.code IN (
    'APPLICATION_VIEW','APPLICATION_CREATE','APPLICATION_UPDATE','AUDIT_VIEW');
--rollback DELETE FROM role_permissions WHERE permission_id IN (SELECT id FROM permissions WHERE code IN ('APPLICATION_VIEW','APPLICATION_CREATE','APPLICATION_UPDATE','AUDIT_VIEW')); DELETE FROM permissions WHERE code IN ('APPLICATION_VIEW','APPLICATION_CREATE','APPLICATION_UPDATE','AUDIT_VIEW');
