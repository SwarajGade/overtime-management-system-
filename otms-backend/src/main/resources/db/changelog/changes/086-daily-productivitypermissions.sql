
--liquibase formatted sql

--changeset otms:086-daily-productivity-permissions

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
    'DAILY_PRODUCTIVITY_RANKING_VIEW',
    'View Daily Productivity Rankings',
    'Allows viewing daily productivity rankings and production reports by department, date range, and work type.',
    'DAILY_PRODUCTIVITY',
    TRUE,
    TRUE
)
ON CONFLICT (code)
DO UPDATE SET
    active = TRUE,
    name = EXCLUDED.name,
    description = EXCLUDED.description;
