--liquibase formatted sql
--changeset otms:053-ot-backdate-reason
ALTER TABLE ot_requests ADD COLUMN backdate_reason VARCHAR(500);
ALTER TABLE ot_requests ADD COLUMN backdate_policy_applied BOOLEAN NOT NULL DEFAULT FALSE;

--rollback ALTER TABLE ot_requests DROP COLUMN backdate_policy_applied;
--rollback ALTER TABLE ot_requests DROP COLUMN backdate_reason;
