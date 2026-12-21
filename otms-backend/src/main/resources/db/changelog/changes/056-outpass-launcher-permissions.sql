--liquibase formatted sql

--changeset otms:056-outpass-launcher-permissions

INSERT INTO application_permissions (
    application_id,
    permission_id
)
SELECT
    a.id,
    p.id
FROM applications a
CROSS JOIN permissions p
WHERE a.code = 'OUTPASS_MANAGEMENT'
  AND p.code IN (
      'OUTPASS_PASS_TYPE_VIEW',
      'OUTPASS_REQUEST_VIEW',
      'OUTPASS_REQUEST_CREATE',
      'OUTPASS_APPROVE',
      'OUTPASS_VERIFY',
      'OUTPASS_GATE',
      'OUTPASS_CHECKPOINT_VIEW',
      'OUTPASS_CHECKPOINT_MANAGE',
      'OUTPASS_REPORT_VIEW'
  )
  AND NOT EXISTS (
      SELECT 1
      FROM application_permissions ap
      WHERE ap.application_id = a.id
        AND ap.permission_id = p.id
  );

--rollback DELETE FROM application_permissions
--rollback WHERE application_id = (
--rollback     SELECT id FROM applications
--rollback     WHERE code = 'OUTPASS_MANAGEMENT'
--rollback )
--rollback AND permission_id IN (
--rollback     SELECT id FROM permissions
--rollback     WHERE code IN (
--rollback         'OUTPASS_REQUEST_VIEW',
--rollback         'OUTPASS_REQUEST_CREATE',
--rollback         'OUTPASS_APPROVE',
--rollback         'OUTPASS_VERIFY',
--rollback         'OUTPASS_GATE',
--rollback         'OUTPASS_CHECKPOINT_VIEW',
--rollback         'OUTPASS_CHECKPOINT_MANAGE',
--rollback         'OUTPASS_REPORT_VIEW'
--rollback     )
--rollback );