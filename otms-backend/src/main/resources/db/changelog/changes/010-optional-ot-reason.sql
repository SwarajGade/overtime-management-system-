--liquibase formatted sql

--changeset otms:010-optional-ot-reason
ALTER TABLE ot_request_items ALTER COLUMN reason DROP NOT NULL;
ALTER TABLE ot_request_items DROP CONSTRAINT chk_ot_items_reason;
ALTER TABLE ot_request_items ADD CONSTRAINT chk_ot_items_reason
    CHECK (reason IS NULL OR LENGTH(TRIM(reason)) > 0);

--rollback ALTER TABLE ot_request_items DROP CONSTRAINT chk_ot_items_reason;
--rollback ALTER TABLE ot_request_items ADD CONSTRAINT chk_ot_items_reason CHECK (LENGTH(TRIM(reason)) > 0);
--rollback ALTER TABLE ot_request_items ALTER COLUMN reason SET NOT NULL;
