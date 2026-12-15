--liquibase formatted sql
--changeset otms:015-user-employee-integration

ALTER TABLE users
    ADD COLUMN employee_id BIGINT;

ALTER TABLE users
    ADD CONSTRAINT fk_users_employee
    FOREIGN KEY (employee_id)
    REFERENCES employees(id)
    ON DELETE RESTRICT;

ALTER TABLE users
    ADD CONSTRAINT uq_users_employee_id
    UNIQUE (employee_id);

ALTER TABLE employees
    ADD COLUMN profile_completed BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE employees
    ALTER COLUMN profile_completed SET DEFAULT FALSE;

ALTER TABLE employees
    ALTER COLUMN department_id DROP NOT NULL;

ALTER TABLE employees
    ADD CONSTRAINT chk_employees_profile_department
    CHECK (
        profile_completed = FALSE
        OR department_id IS NOT NULL
    );

--rollback ALTER TABLE employees DROP CONSTRAINT chk_employees_profile_department;
--rollback ALTER TABLE employees ALTER COLUMN department_id SET NOT NULL;
--rollback ALTER TABLE employees DROP COLUMN profile_completed;
--rollback ALTER TABLE users DROP CONSTRAINT uq_users_employee_id;
--rollback ALTER TABLE users DROP CONSTRAINT fk_users_employee;
--rollback ALTER TABLE users DROP COLUMN employee_id;