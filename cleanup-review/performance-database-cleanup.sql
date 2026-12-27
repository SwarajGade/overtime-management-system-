-- REVIEW ONLY. Run after confirming deployment scope and taking a database backup.
BEGIN;
-- Abort if any outside table still refers to these objects.
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint c
    JOIN pg_class parent ON parent.oid = c.confrelid
    JOIN pg_class child ON child.oid = c.conrelid
    WHERE c.contype = 'f'
      AND parent.relname IN ('performance_criteria','employee_performance','performance_scores','performance_approvals')
      AND child.relname NOT IN ('performance_criteria','employee_performance','performance_scores','performance_approvals')
  ) THEN RAISE EXCEPTION 'External foreign key references performance tables'; END IF;
END $$;
DELETE FROM user_permissions WHERE permission_id IN (SELECT id FROM permissions WHERE code = 'PERFORMANCE_SUMMARY_VIEW');
DELETE FROM role_permissions WHERE permission_id IN (SELECT id FROM permissions WHERE code = 'PERFORMANCE_SUMMARY_VIEW');
DELETE FROM permissions WHERE code = 'PERFORMANCE_SUMMARY_VIEW';
DROP TABLE IF EXISTS performance_approvals;
DROP TABLE IF EXISTS performance_scores;
DROP TABLE IF EXISTS employee_performance;
DROP TABLE IF EXISTS performance_criteria;
COMMIT;
