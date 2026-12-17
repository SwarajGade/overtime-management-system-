--liquibase formatted sql
--changeset otms:036-split-performance-permissions
INSERT INTO permissions (code, name, module_code) VALUES
('PERFORMANCE_COSTING', 'Performance Reports Costing', 'PERFORMANCE_REPORTS'),
('PERFORMANCE_EMPLOYEE', 'Performance Reports Employee Performance', 'PERFORMANCE_REPORTS');

INSERT INTO role_permissions (role_id, permission_id)
SELECT DISTINCT existing.role_id, new_permission.id
FROM role_permissions existing
JOIN permissions old_permission ON old_permission.id = existing.permission_id
JOIN permissions new_permission ON new_permission.code IN ('PERFORMANCE_COSTING', 'PERFORMANCE_EMPLOYEE')
WHERE old_permission.code IN ('OSTICKET_AGENT_LOGIN', 'OSTICKET_CREATE_TICKET')
ON CONFLICT DO NOTHING;

DELETE FROM application_permissions ap USING applications app
WHERE ap.application_id = app.id AND app.code = 'PERFORMANCE_REPORTS';
INSERT INTO application_permissions (application_id, permission_id)
SELECT app.id, p.id FROM applications app CROSS JOIN permissions p
WHERE app.code = 'PERFORMANCE_REPORTS'
AND p.code IN ('PERFORMANCE_COSTING', 'PERFORMANCE_EMPLOYEE');

UPDATE applications SET internal_route = '/performance' WHERE code = 'PERFORMANCE_REPORTS';
