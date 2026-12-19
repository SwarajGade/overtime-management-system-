--liquibase formatted sql
--changeset otms:041-employee-work-type
ALTER TABLE employees ADD COLUMN work_type VARCHAR(100);
--rollback ALTER TABLE employees DROP COLUMN work_type;
