--liquibase formatted sql

--changeset otms:072-performance-permissions

INSERT INTO permissions (
    code,
    name,
    description,
    module_code,
    active
)
VALUES (
    'PERFORMANCE_SUMMARY_VIEW',
    'View Performance Summary',
    'Allows viewing employee and department performance summaries',
    'PERFORMANCE',
    TRUE
)
ON CONFLICT (code) DO NOTHING;
