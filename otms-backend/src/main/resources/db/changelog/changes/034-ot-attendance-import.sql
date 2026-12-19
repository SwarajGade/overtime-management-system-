--liquibase formatted sql
--changeset otms:034-ot-attendance-import
ALTER TABLE ot_request_items ADD COLUMN actual_login_at TIMESTAMP(0);
ALTER TABLE ot_request_items ADD COLUMN actual_logout_at TIMESTAMP(0);
ALTER TABLE ot_request_items ADD CONSTRAINT chk_actual_attendance_pair CHECK (
    (actual_login_at IS NULL AND actual_logout_at IS NULL) OR
    (actual_login_at IS NOT NULL AND actual_logout_at IS NOT NULL AND actual_logout_at > actual_login_at)
);
