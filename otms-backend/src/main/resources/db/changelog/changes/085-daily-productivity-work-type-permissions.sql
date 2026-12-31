
--liquibase formatted sql

--changeset otms:085-daily-productivity-work-type-permissions

INSERT INTO permissions (
    code,
    name,
    description,
    module_code,
    system_permission,
    active
)
VALUES
(
    'WORK_TYPE_VIEW',
    'View Productivity Work Types',
    'Allows viewing daily productivity work types',
    'DAILY_PRODUCTIVITY',
    TRUE,
    TRUE
),
(
    'WORK_TYPE_CREATE',
    'Create Productivity Work Types',
    'Allows creating daily productivity work types',
    'DAILY_PRODUCTIVITY',
    TRUE,
    TRUE
),
(
    'WORK_TYPE_UPDATE',
    'Update Productivity Work Types',
    'Allows updating daily productivity work types',
    'DAILY_PRODUCTIVITY',
    TRUE,
    TRUE
)
ON CONFLICT (code)
DO UPDATE SET
    active = TRUE,
    name = EXCLUDED.name,
    description = EXCLUDED.description;
