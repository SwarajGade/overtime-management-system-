--liquibase formatted sql
--changeset otms:052-ot-backdate-permission
INSERT INTO permissions (code, name, description, module_code)
VALUES ('OT_REQUEST_BACKDATE_CREATE', 'Register backdated overtime',
        'Allows OT request creation or work-date changes up to the authorized backdate limit when the operation permission is also held',
        'OVERTIME_MANAGEMENT');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code IN ('ADMIN', 'SUPER_ADMIN') AND p.code = 'OT_REQUEST_BACKDATE_CREATE'
ON CONFLICT DO NOTHING;

--rollback DELETE FROM role_permissions WHERE permission_id = (SELECT id FROM permissions WHERE code = 'OT_REQUEST_BACKDATE_CREATE');
--rollback DELETE FROM permissions WHERE code = 'OT_REQUEST_BACKDATE_CREATE';
