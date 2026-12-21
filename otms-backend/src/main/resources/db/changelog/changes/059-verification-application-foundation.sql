--liquibase formatted sql

--changeset otms:059-verification-application-foundation

INSERT INTO permissions (
    code,
    name,
    description,
    module_code
)
VALUES
(
    'SALE_VERIFICATION_VIEW',
    'View sale verification',
    'View sale verification records and results',
    'VERIFICATION'
),
(
    'SALE_VERIFICATION_UPDATE',
    'Update sale verification',
    'Process and update sale verification records',
    'VERIFICATION'
),
(
    'ATTENDANCE_VERIFICATION_VIEW',
    'View attendance verification',
    'View attendance verification records and results',
    'VERIFICATION'
),
(
    'ATTENDANCE_VERIFICATION_UPDATE',
    'Update attendance verification',
    'Process and update attendance verification records',
    'VERIFICATION'
),
(
    'WASTAGE_VERIFICATION_VIEW',
    'View wastage verification',
    'View wastage verification records and results',
    'VERIFICATION'
),
(
    'WASTAGE_VERIFICATION_UPDATE',
    'Update wastage verification',
    'Process and update wastage verification records',
    'VERIFICATION'
)
ON CONFLICT (code) DO NOTHING;

INSERT INTO application_permissions (
    application_id,
    permission_id
)
SELECT
    application.id,
    permission.id
FROM applications application
CROSS JOIN permissions permission
WHERE application.code = 'VERIFICATION'
  AND permission.code IN (
      'SALE_VERIFICATION_VIEW',
      'SALE_VERIFICATION_UPDATE',
      'ATTENDANCE_VERIFICATION_VIEW',
      'ATTENDANCE_VERIFICATION_UPDATE',
      'WASTAGE_VERIFICATION_VIEW',
      'WASTAGE_VERIFICATION_UPDATE'
  )
ON CONFLICT DO NOTHING;

--rollback DELETE FROM application_permissions WHERE permission_id IN (SELECT id FROM permissions WHERE code IN ('SALE_VERIFICATION_VIEW','SALE_VERIFICATION_UPDATE','ATTENDANCE_VERIFICATION_VIEW','ATTENDANCE_VERIFICATION_UPDATE','WASTAGE_VERIFICATION_VIEW','WASTAGE_VERIFICATION_UPDATE'));
--rollback DELETE FROM user_permissions WHERE permission_id IN (SELECT id FROM permissions WHERE code IN ('SALE_VERIFICATION_VIEW','SALE_VERIFICATION_UPDATE','ATTENDANCE_VERIFICATION_VIEW','ATTENDANCE_VERIFICATION_UPDATE','WASTAGE_VERIFICATION_VIEW','WASTAGE_VERIFICATION_UPDATE'));
--rollback DELETE FROM role_permissions WHERE permission_id IN (SELECT id FROM permissions WHERE code IN ('SALE_VERIFICATION_VIEW','SALE_VERIFICATION_UPDATE','ATTENDANCE_VERIFICATION_VIEW','ATTENDANCE_VERIFICATION_UPDATE','WASTAGE_VERIFICATION_VIEW','WASTAGE_VERIFICATION_UPDATE'));
--rollback DELETE FROM permissions WHERE code IN ('SALE_VERIFICATION_VIEW','SALE_VERIFICATION_UPDATE','ATTENDANCE_VERIFICATION_VIEW','ATTENDANCE_VERIFICATION_UPDATE','WASTAGE_VERIFICATION_VIEW','WASTAGE_VERIFICATION_UPDATE');