--liquibase formatted sql

--changeset otms:078-performance-permission-mapping

-- =====================================================
-- 1. Normalize performance permission module code
-- =====================================================

UPDATE permissions
SET module_code = 'PERFORMANCE_REPORTS',
    updated_at = CURRENT_TIMESTAMP
WHERE code = 'PERFORMANCE_SUMMARY_VIEW'
  AND module_code = 'PERFORMANCE';


-- =====================================================
-- 2. Map performance summary permission to existing
--    employee performance roles
-- =====================================================

INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT DISTINCT
    rp.role_id,
    target_permission.id
FROM role_permissions rp
JOIN permissions source_permission
    ON source_permission.id = rp.permission_id
CROSS JOIN permissions target_permission
WHERE source_permission.code = 'PERFORMANCE_EMPLOYEE'
  AND target_permission.code = 'PERFORMANCE_SUMMARY_VIEW'
  AND NOT EXISTS (
      SELECT 1
      FROM role_permissions existing
      WHERE existing.role_id = rp.role_id
        AND existing.permission_id = target_permission.id
  );