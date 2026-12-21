--liquibase formatted sql
--changeset otms:060-direct-employee-supervision-scope
CREATE OR REPLACE VIEW effective_employee_supervision AS
WITH direct_supervision AS (
    SELECT se.supervisor_id, se.employee_id, e.department_id
    FROM supervisor_employees se
    JOIN users u ON u.id = se.supervisor_id AND u.active = TRUE
    JOIN employees e ON e.id = se.employee_id AND e.active = TRUE
    JOIN departments d ON d.id = e.department_id AND d.active = TRUE
)
SELECT supervisor_id, employee_id, department_id FROM direct_supervision
UNION
SELECT team.manager_user_id, direct.employee_id, direct.department_id
FROM reporting_team_members team
JOIN direct_supervision direct ON direct.supervisor_id = team.subordinate_user_id
    AND direct.department_id = team.department_id;
