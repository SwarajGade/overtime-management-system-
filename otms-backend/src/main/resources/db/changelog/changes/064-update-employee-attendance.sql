--liquibase formatted sql

--changeset otms:064-update-employee-attendance

-- Add audit columns to track attendance modifications.
ALTER TABLE employee_attendance
    ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN updated_by BIGINT;

-- Establish the relationship with the user who modified attendance.
ALTER TABLE employee_attendance
    ADD CONSTRAINT fk_employee_attendance_updated_by
        FOREIGN KEY (updated_by)
        REFERENCES users (id)
        ON DELETE SET NULL;

--rollback ALTER TABLE employee_attendance DROP CONSTRAINT fk_employee_attendance_updated_by;
--rollback ALTER TABLE employee_attendance DROP COLUMN updated_by, DROP COLUMN updated_at;