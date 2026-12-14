--liquibase formatted sql

--changeset otms:013-employee-overtime-grace
ALTER TABLE employees ADD COLUMN overtime_grace_minutes INTEGER NOT NULL DEFAULT 60;
ALTER TABLE employees ADD CONSTRAINT chk_employees_overtime_grace_minutes
    CHECK (overtime_grace_minutes BETWEEN 0 AND 1440);

--rollback ALTER TABLE employees DROP CONSTRAINT chk_employees_overtime_grace_minutes;
--rollback ALTER TABLE employees DROP COLUMN overtime_grace_minutes;
