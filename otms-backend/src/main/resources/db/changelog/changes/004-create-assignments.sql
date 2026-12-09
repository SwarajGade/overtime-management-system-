--liquibase formatted sql

--changeset otms:004-create-assignments

CREATE TABLE user_departments (

    user_id BIGINT NOT NULL,

    department_id BIGINT NOT NULL,

    assigned_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_user_departments
        PRIMARY KEY (user_id, department_id),

    CONSTRAINT fk_user_departments_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_user_departments_department
        FOREIGN KEY (department_id)
        REFERENCES departments(id)
        ON DELETE RESTRICT

);

CREATE INDEX idx_user_departments_department
    ON user_departments(department_id);


CREATE TABLE supervisor_employees (

    employee_id BIGINT PRIMARY KEY,

    supervisor_id BIGINT NOT NULL,

    assigned_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_supervisor_employees_employee
        FOREIGN KEY (employee_id)
        REFERENCES employees(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_supervisor_employees_supervisor
        FOREIGN KEY (supervisor_id)
        REFERENCES users(id)
        ON DELETE RESTRICT

);

CREATE INDEX idx_supervisor_employees_supervisor
    ON supervisor_employees(supervisor_id);

--rollback DROP TABLE supervisor_employees;
--rollback DROP TABLE user_departments;