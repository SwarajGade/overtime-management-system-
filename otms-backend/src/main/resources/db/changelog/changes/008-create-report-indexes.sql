--liquibase formatted sql

--changeset otms:008-create-report-indexes

CREATE INDEX IF NOT EXISTS idx_ot_requests_report
ON ot_requests (status, work_date, department_id);

CREATE INDEX IF NOT EXISTS idx_ot_requests_supervisor_report
ON ot_requests (supervisor_id, work_date, status);

CREATE INDEX IF NOT EXISTS idx_ot_requests_department_report
ON ot_requests (department_id, work_date, status);

CREATE INDEX IF NOT EXISTS idx_ot_items_employee_report
ON ot_request_items (employee_id, ot_request_id);

--rollback DROP INDEX IF EXISTS idx_ot_items_employee_report;
--rollback DROP INDEX IF EXISTS idx_ot_requests_department_report;
--rollback DROP INDEX IF EXISTS idx_ot_requests_supervisor_report;
--rollback DROP INDEX IF EXISTS idx_ot_requests_report;