--liquibase formatted sql
--changeset otms:031-remove-self-assignments
DELETE FROM supervisor_employees se
USING users u
WHERE se.supervisor_id = u.id
  AND se.employee_id = u.employee_id;
