--liquibase formatted sql

--changeset otms:012-general-manager-approval
ALTER TABLE users DROP CONSTRAINT chk_users_role;
ALTER TABLE users ADD CONSTRAINT chk_users_role CHECK (
    role IN ('ADMIN', 'SUPERVISOR', 'PRODUCTION_MANAGER', 'GENERAL_MANAGER', 'MANAGEMENT'));

ALTER TABLE ot_requests DROP CONSTRAINT chk_ot_requests_status;
ALTER TABLE ot_requests ADD CONSTRAINT chk_ot_requests_status CHECK (
    status IN ('DRAFT', 'PENDING_PRODUCTION_APPROVAL', 'PRODUCTION_REJECTED',
        'PENDING_GENERAL_MANAGER_APPROVAL', 'GENERAL_MANAGER_REJECTED',
        'PENDING_MANAGEMENT_APPROVAL', 'MANAGEMENT_REJECTED', 'APPROVED'));

-- Requests already awaiting management approval are grandfathered into the new stage.
-- Keep historical approval entries unchanged for audit purposes.
UPDATE ot_requests SET status = 'PENDING_GENERAL_MANAGER_APPROVAL'
WHERE status = 'PENDING_MANAGEMENT_APPROVAL';

ALTER TABLE ot_approval_history DROP CONSTRAINT chk_ot_approval_level;
ALTER TABLE ot_approval_history ADD CONSTRAINT chk_ot_approval_level CHECK (
    approval_level IN ('PRODUCTION', 'GENERAL_MANAGER', 'MANAGEMENT'));
ALTER TABLE ot_approval_history DROP CONSTRAINT chk_ot_approval_transition;
ALTER TABLE ot_approval_history ADD CONSTRAINT chk_ot_approval_transition CHECK (
    (approval_level = 'PRODUCTION' AND previous_status = 'PENDING_PRODUCTION_APPROVAL'
        AND ((decision = 'APPROVED' AND new_status IN
             ('PENDING_GENERAL_MANAGER_APPROVAL', 'PENDING_MANAGEMENT_APPROVAL'))
          OR (decision = 'REJECTED' AND new_status = 'PRODUCTION_REJECTED')))
    OR (approval_level = 'GENERAL_MANAGER' AND previous_status = 'PENDING_GENERAL_MANAGER_APPROVAL'
        AND ((decision = 'APPROVED' AND new_status = 'PENDING_MANAGEMENT_APPROVAL')
          OR (decision = 'REJECTED' AND new_status = 'GENERAL_MANAGER_REJECTED')))
    OR (approval_level = 'MANAGEMENT' AND previous_status = 'PENDING_MANAGEMENT_APPROVAL'
        AND ((decision = 'APPROVED' AND new_status = 'APPROVED')
          OR (decision = 'REJECTED' AND new_status = 'MANAGEMENT_REJECTED'))));

--rollback ALTER TABLE ot_approval_history DROP CONSTRAINT chk_ot_approval_transition;
--rollback ALTER TABLE ot_approval_history DROP CONSTRAINT chk_ot_approval_level;
--rollback ALTER TABLE ot_requests DROP CONSTRAINT chk_ot_requests_status;
--rollback ALTER TABLE users DROP CONSTRAINT chk_users_role;
