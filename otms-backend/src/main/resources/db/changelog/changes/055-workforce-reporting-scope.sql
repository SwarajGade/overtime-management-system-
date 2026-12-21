--liquibase formatted sql
--changeset otms:055-workforce-reporting-scope
CREATE VIEW
    reporting_team_members AS
WITH RECURSIVE
    valid_edges AS (
        SELECT
            rh.manager_user_id,
            rh.subordinate_user_id,
            rh.department_id
        FROM
            user_reporting_hierarchy rh
            JOIN users manager ON manager.id = rh.manager_user_id
            AND manager.active = TRUE
            JOIN users subordinate ON subordinate.id = rh.subordinate_user_id
            AND subordinate.active = TRUE
            JOIN departments d ON d.id = rh.department_id
            AND d.active = TRUE
            JOIN user_departments manager_department ON manager_department.user_id = rh.manager_user_id
            AND manager_department.department_id = rh.department_id
            JOIN user_departments subordinate_department ON subordinate_department.user_id = rh.subordinate_user_id
            AND subordinate_department.department_id = rh.department_id
        WHERE
            rh.active = TRUE
    ),
    team (
        manager_user_id,
        subordinate_user_id,
        department_id
    ) AS (
        SELECT
            manager_user_id,
            subordinate_user_id,
            department_id
        FROM
            valid_edges
        UNION
        SELECT
            t.manager_user_id,
            rh.subordinate_user_id,
            t.department_id
        FROM
            team t
            JOIN valid_edges rh ON rh.manager_user_id = t.subordinate_user_id
            AND rh.department_id = t.department_id
    )
SELECT
    manager_user_id,
    subordinate_user_id,
    department_id
FROM
    team
WHERE
    manager_user_id <> subordinate_user_id;

CREATE VIEW
    effective_employee_supervision AS
WITH
    direct_supervision AS (
        SELECT
            se.supervisor_id,
            se.employee_id,
            e.department_id
        FROM
            supervisor_employees se
            JOIN users u ON u.id = se.supervisor_id
            AND u.active = TRUE
            JOIN employees e ON e.id = se.employee_id
            AND e.active = TRUE
            JOIN departments d ON d.id = e.department_id
            AND d.active = TRUE
            JOIN user_departments ud ON ud.user_id = se.supervisor_id
            AND ud.department_id = e.department_id
    )
SELECT
    supervisor_id,
    employee_id,
    department_id
FROM
    direct_supervision
UNION
SELECT
    team.manager_user_id AS supervisor_id,
    direct.employee_id,
    direct.department_id
FROM
    reporting_team_members team
    JOIN direct_supervision direct ON direct.supervisor_id = team.subordinate_user_id
    AND direct.department_id = team.department_id;

--rollback DROP VIEW effective_employee_supervision;
--rollback DROP VIEW reporting_team_members;