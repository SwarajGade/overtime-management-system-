--liquibase formatted sql
--changeset otms:025-link-users-employees
ALTER TABLE users ADD COLUMN employee_id BIGINT;
ALTER TABLE users ADD CONSTRAINT fk_users_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE RESTRICT;
ALTER TABLE users ADD CONSTRAINT uk_users_employee UNIQUE (employee_id);
CREATE INDEX idx_users_employee ON users(employee_id);
-- Existing accounts require reviewed identity matching before this column can become mandatory.
--rollback ALTER TABLE users DROP CONSTRAINT uk_users_employee; ALTER TABLE users DROP CONSTRAINT fk_users_employee; DROP INDEX idx_users_employee; ALTER TABLE users DROP COLUMN employee_id;
