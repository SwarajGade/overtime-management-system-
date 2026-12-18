--liquibase formatted sql
--changeset otms:033-ot-verification-permissions
INSERT INTO permissions (code, name, module_code) VALUES
('OT_VERIFICATION_VIEW', 'View OT Verification', 'OVERTIME_MANAGEMENT'),
('OT_VERIFICATION_UPDATE', 'Verify Completed OT', 'OVERTIME_MANAGEMENT');
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code = 'ADMIN' AND p.code IN ('OT_VERIFICATION_VIEW', 'OT_VERIFICATION_UPDATE');
