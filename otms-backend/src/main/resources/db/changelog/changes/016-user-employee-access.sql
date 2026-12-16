--liquibase formatted sql

--changeset otms:016-user-employee-access
ALTER TABLE users ADD COLUMN employee_id BIGINT;
ALTER TABLE users ADD CONSTRAINT fk_users_employee
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE RESTRICT;
ALTER TABLE users ADD CONSTRAINT uk_users_employee UNIQUE (employee_id);

CREATE TABLE user_permissions (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    permission_code VARCHAR(80) NOT NULL,
    PRIMARY KEY (user_id, permission_code)
);

CREATE TABLE user_access_departments (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    department_id BIGINT NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    PRIMARY KEY (user_id, department_id)
);
CREATE INDEX idx_user_access_departments_department
    ON user_access_departments(department_id);

CREATE TABLE user_access_employees (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
    PRIMARY KEY (user_id, employee_id)
);
CREATE INDEX idx_user_access_employees_employee
    ON user_access_employees(employee_id);

--rollback DROP TABLE user_access_employees;
--rollback DROP TABLE user_access_departments;
--rollback DROP TABLE user_permissions;
--rollback ALTER TABLE users DROP CONSTRAINT uk_users_employee;
--rollback ALTER TABLE users DROP CONSTRAINT fk_users_employee;
--rollback ALTER TABLE users DROP COLUMN employee_id;
