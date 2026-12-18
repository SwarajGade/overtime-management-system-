--liquibase formatted sql
--changeset otms:032-ot-verification
ALTER TABLE ot_requests ADD COLUMN verified_at TIMESTAMPTZ;
ALTER TABLE ot_requests ADD COLUMN verified_by BIGINT REFERENCES users(id);
ALTER TABLE ot_request_items ADD COLUMN completed_minutes INTEGER;
ALTER TABLE ot_request_items ADD COLUMN verified_earnings_inr NUMERIC(12, 2);
ALTER TABLE ot_request_items ADD CONSTRAINT chk_completed_minutes CHECK (completed_minutes >= 0 AND completed_minutes < 1440);
ALTER TABLE ot_request_items ADD CONSTRAINT chk_verified_earnings CHECK (verified_earnings_inr >= 0);
