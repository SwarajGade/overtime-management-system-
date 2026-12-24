--liquibase formatted sql

--changeset otms:067-seed-default-outpass-types

INSERT INTO outpass_types (
    code,
    name,
    description,
    color_code,
    movement_type,
    number_prefix,
    default_duration_minutes,
    max_duration_minutes,
    approval_required,
    verification_required,
    return_required,
    reason_required,
    active,
    created_at,
    updated_at,
    version
)
VALUES (
    'GENERAL_OUTPASS',
    'General Outpass',
    'Default pass for general employee movement',
    '#eff0f1',
    'EXTERNAL',
    'OP',
    NULL,
    NULL,
    TRUE,
    TRUE,
    TRUE,
    TRUE,
    TRUE,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    0
)
ON CONFLICT (code) DO NOTHING;

INSERT INTO outpass_types (
    code,
    name,
    description,
    color_code,
    movement_type,
    number_prefix,
    default_duration_minutes,
    max_duration_minutes,
    approval_required,
    verification_required,
    return_required,
    reason_required,
    active,
    created_at,
    updated_at,
    version
)
VALUES (
    'GOLD_PASS',
    'Gold / Stones Pass',
    'Default pass for gold and stones movement',
    '#CA8A04',
    'EXTERNAL',
    'GP',
    NULL,
    NULL,
    TRUE,
    TRUE,
    TRUE,
    TRUE,
    TRUE,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    0
)
ON CONFLICT (code) DO NOTHING;