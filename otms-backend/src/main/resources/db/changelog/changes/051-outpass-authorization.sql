--liquibase formatted sql
--changeset otms:051-outpass-authorization
INSERT INTO permissions (code, name, description, module_code) VALUES
('OUTPASS_CHECKPOINT_VIEW', 'View outpass checkpoints', 'View configured outpass checkpoints', 'OUTPASS_MANAGEMENT'),
('OUTPASS_CHECKPOINT_MANAGE', 'Manage outpass checkpoints', 'Create and change outpass checkpoints', 'OUTPASS_MANAGEMENT'),
('OUTPASS_REPORT_VIEW', 'View outpass reports', 'View outpass dashboard and movement reports', 'OUTPASS_MANAGEMENT'),
('OUTPASS_REPORT_EXPORT', 'Export outpass reports', 'Export scoped outpass movements to Excel', 'OUTPASS_MANAGEMENT'),
('OUTPASS_REPORT_SCOPE_ALL', 'Global outpass report scope', 'View outpass reports across departments with a report operation permission', 'OUTPASS_MANAGEMENT'),
('OUTPASS_OPERATION_SCOPE_ALL', 'Global outpass operation scope', 'Process outpasses across departments with approval, verification or gate permission', 'OUTPASS_MANAGEMENT'),
('OUTPASS_REQUEST_CANCEL', 'Cancel outpass requests', 'Cancel eligible outpass requests', 'OUTPASS_MANAGEMENT');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE (p.code IN ('OUTPASS_CHECKPOINT_VIEW','OUTPASS_CHECKPOINT_MANAGE','OUTPASS_REQUEST_CANCEL','OUTPASS_OPERATION_SCOPE_ALL')
       AND r.code IN ('ADMIN','SUPER_ADMIN'))
   OR (p.code IN ('OUTPASS_REPORT_VIEW','OUTPASS_REPORT_EXPORT')
       AND r.code IN ('ADMIN','MANAGEMENT','SUPER_ADMIN'))
   OR (p.code = 'OUTPASS_REPORT_SCOPE_ALL' AND r.code = 'MANAGEMENT')
ON CONFLICT DO NOTHING;

--rollback DELETE FROM role_permissions WHERE permission_id IN (SELECT id FROM permissions WHERE code IN ('OUTPASS_CHECKPOINT_VIEW','OUTPASS_CHECKPOINT_MANAGE','OUTPASS_REPORT_VIEW','OUTPASS_REPORT_EXPORT','OUTPASS_REPORT_SCOPE_ALL','OUTPASS_OPERATION_SCOPE_ALL','OUTPASS_REQUEST_CANCEL'));
--rollback DELETE FROM permissions WHERE code IN ('OUTPASS_CHECKPOINT_VIEW','OUTPASS_CHECKPOINT_MANAGE','OUTPASS_REPORT_VIEW','OUTPASS_REPORT_EXPORT','OUTPASS_REPORT_SCOPE_ALL','OUTPASS_OPERATION_SCOPE_ALL','OUTPASS_REQUEST_CANCEL');
