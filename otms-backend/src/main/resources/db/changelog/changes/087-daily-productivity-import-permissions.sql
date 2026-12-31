
--liquibase formatted sql

--changeset otms:086-daily-productivity-import-permissions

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
    'DAILY_PRODUCTIVITY_IMPORT',
    'Import Daily Productivity',
    'Allows downloading the import template, previewing uploaded productivity data, and confirming imports.',
    'DAILY_PRODUCTIVITY',
    TRUE,
    TRUE
),
(
    'DAILY_PRODUCTIVITY_HISTORY_VIEW',
    'View Daily Productivity Import History',
    'Allows viewing the history of daily productivity imports.',
    'DAILY_PRODUCTIVITY',
    TRUE,
    TRUE
)
ON CONFLICT (code)
DO UPDATE SET
    active = TRUE,
    name = EXCLUDED.name,
    description = EXCLUDED.description;
