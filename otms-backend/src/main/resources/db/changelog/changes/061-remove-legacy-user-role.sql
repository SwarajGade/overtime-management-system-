--liquibase formatted sql
--changeset otms:061-remove-legacy-user-role
--precondition-sql-check expectedResult:0 SELECT COUNT(*) FROM users u WHERE u.role <> 'EMPLOYEE' AND NOT EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id AND r.code = u.role)
ALTER TABLE users DROP COLUMN role;
