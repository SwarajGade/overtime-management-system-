--liquibase formatted sql
--changeset otms:035-split-osticket-permissions
INSERT INTO permissions (code, name, module_code) VALUES
('OSTICKET_AGENT_LOGIN', 'osTicket Agent Login', 'OSTICKET'),
('OSTICKET_CREATE_TICKET', 'osTicket Create Ticket', 'OSTICKET');

INSERT INTO role_permissions (role_id, permission_id)
SELECT old_grant.role_id, new_permission.id
FROM role_permissions old_grant
JOIN permissions old_permission ON old_permission.id = old_grant.permission_id AND old_permission.code = 'OSTICKET_ACCESS'
JOIN permissions new_permission ON new_permission.code IN ('OSTICKET_AGENT_LOGIN', 'OSTICKET_CREATE_TICKET')
ON CONFLICT DO NOTHING;

DELETE FROM application_permissions ap USING permissions p
WHERE ap.permission_id = p.id AND p.code = 'OSTICKET_ACCESS';
INSERT INTO application_permissions (application_id, permission_id)
SELECT app.id, p.id FROM applications app CROSS JOIN permissions p
WHERE app.code IN ('OSTICKET', 'PERFORMANCE_REPORTS')
AND p.code IN ('OSTICKET_AGENT_LOGIN', 'OSTICKET_CREATE_TICKET')
ON CONFLICT DO NOTHING;

DELETE FROM role_permissions rp USING permissions p
WHERE rp.permission_id = p.id AND p.code = 'OSTICKET_ACCESS';
DELETE FROM permissions WHERE code = 'OSTICKET_ACCESS';
