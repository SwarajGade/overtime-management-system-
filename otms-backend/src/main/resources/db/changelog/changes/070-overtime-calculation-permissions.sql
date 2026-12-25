--liquibase formatted sql

--changeset otms:070-overtime-calculation-permissions

-- =========================================================
-- REGISTER OVERTIME CALCULATION PERMISSIONS
-- =========================================================

INSERT INTO permissions (
    code,
    name,
    description,
    module_code
)
VALUES
(
    'OT_CALCULATION_VIEW',
    'View overtime calculations',
    'View employee overtime calculations and salary amounts',
    'OVERTIME'
),
(
    'OT_CALCULATION_SCOPE_ALL',
    'Access all overtime calculations',
    'Access overtime calculations across all departments',
    'OVERTIME'
),
(
    'OT_CALCULATION_JOB_VIEW',
    'View overtime calculation jobs',
    'Monitor background overtime calculation jobs',
    'OVERTIME'
),
(
    'OT_CALCULATION_BACKFILL',
    'Process historical overtime',
    'Queue historical approved overtime for calculation',
    'OVERTIME'
),
(
    'OT_CALCULATION_RECALCULATE',
    'Recalculate employee overtime',
    'Initiate manual employee overtime recalculation',
    'OVERTIME'
),
(
    'OT_CALCULATION_JOB_RETRY',
    'Retry overtime calculation jobs',
    'Retry failed background overtime calculation jobs',
    'OVERTIME'
)
ON CONFLICT (code) DO NOTHING;


-- =========================================================
-- GRANT PERMISSIONS TO SUPER ADMIN
-- =========================================================

INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT
    r.id,
    p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'SUPER_ADMIN'
  AND p.code IN (
      'OT_CALCULATION_VIEW',
      'OT_CALCULATION_SCOPE_ALL',
      'OT_CALCULATION_JOB_VIEW',
      'OT_CALCULATION_BACKFILL',
      'OT_CALCULATION_RECALCULATE',
      'OT_CALCULATION_JOB_RETRY'
  )
ON CONFLICT DO NOTHING;