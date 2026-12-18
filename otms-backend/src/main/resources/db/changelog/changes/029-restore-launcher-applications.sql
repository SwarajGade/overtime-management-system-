--liquibase formatted sql
--changeset otms:029-restore-launcher-applications
UPDATE applications SET name = 'OTMS', description = 'Manage overtime requests, approvals and reports.', display_order = 1 WHERE code = 'OVERTIME_MANAGEMENT';
UPDATE applications SET name = 'osTicket', description = 'Manage support requests and service tickets.', display_order = 2 WHERE code = 'OSTICKET';
UPDATE applications SET name = 'Out Pass', description = 'Manage employee out passes and approvals.', display_order = 3 WHERE code = 'OUTPASS_MANAGEMENT';
UPDATE applications SET active = FALSE WHERE code IN ('EMPLOYEE_MANAGEMENT','MALABAR','AUDIT_MANAGEMENT','VEHICLE_MANAGEMENT','STOCK_MANAGEMENT','WST_VERIFICATION');

INSERT INTO applications (code, name, description, icon_identifier, internal_route, display_order, availability)
VALUES ('PERFORMANCE_REPORTS','Performance Reports','Monitor employee and department performance.','assessment','/osticket',4,'ACTIVE');
INSERT INTO application_permissions (application_id, permission_id)
SELECT a.id, p.id FROM applications a CROSS JOIN permissions p
WHERE a.code = 'PERFORMANCE_REPORTS' AND p.code = 'OSTICKET_ACCESS';

INSERT INTO applications (code, name, description, icon_identifier, display_order, availability)
VALUES
('ORDER','Order','Manage and track production orders.','shopping_cart',5,'UPCOMING'),
('CAD_CAM','CAD/CAM','Manage design and manufacturing workflows.','architecture',6,'UPCOMING'),
('STONE_TICKETS','Stone Tickets','Manage stone-related requests and tickets.','ticket',7,'UPCOMING'),
('DAILY_PRODUCTIVITY','Daily Productivity','Track daily production and workforce productivity.','today',8,'UPCOMING'),
('PPC','PPC','Production planning and control.','manufacturing',9,'UPCOMING'),
('METAL_OUTSTANDING','Metal Outstanding','Manage and track metal inventory and outstanding orders.','manufacturing',10,'UPCOMING'),
('AUDIT_TRAIL','Audit trail','Manage and track audit logs and activities.','manufacturing',11,'UPCOMING');
