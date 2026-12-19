--liquibase formatted sql
--changeset otms:027-create-employee-base-role
INSERT INTO roles (code, name, description, system_role, active)
VALUES ('EMPLOYEE', 'Employee', 'Base account role without business permissions', TRUE, TRUE);
--rollback DELETE FROM user_roles WHERE role_id = (SELECT id FROM roles WHERE code = 'EMPLOYEE'); DELETE FROM roles WHERE code = 'EMPLOYEE';
