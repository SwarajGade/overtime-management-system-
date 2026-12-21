--liquibase formatted sql

--changeset otms:058-register-future-applications

INSERT INTO applications (
    code,
    name,
    description,
    icon_identifier,
    display_order,
    availability,
    active,
    show_upcoming_to_all
)
VALUES
(
    'STOCK_MANAGEMENT',
    'Stock In and Out',
    'Record and monitor stock inward and outward movements.',
    'inventory',
    13,
    'UPCOMING',
    TRUE,
    TRUE
),
(
    'VERIFICATION',
    'Verification',
    'Manage sale, attendance and wastage verification.',
    'verified',
    14,
    'UPCOMING',
    TRUE,
    TRUE
),
(
    'VEHICLE_MANAGEMENT',
    'Vehicle Management',
    'Manage vehicles, assignments and vehicle movements.',
    'vehicle',
    15,
    'UPCOMING',
    TRUE,
    TRUE
),
(
    'DONK_TRANSACTIONS',
    'Donk Transactions',
    'Manage and track Donk transactions.',
    'transactions',
    16,
    'UPCOMING',
    TRUE,
    TRUE
)
ON CONFLICT (code) DO UPDATE
SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    icon_identifier = EXCLUDED.icon_identifier,
    display_order = EXCLUDED.display_order,
    availability = EXCLUDED.availability,
    active = EXCLUDED.active,
    show_upcoming_to_all = EXCLUDED.show_upcoming_to_all,
    updated_at = CURRENT_TIMESTAMP;