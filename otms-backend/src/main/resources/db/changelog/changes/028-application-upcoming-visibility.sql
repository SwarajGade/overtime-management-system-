--liquibase formatted sql
--changeset otms:028-application-upcoming-visibility
ALTER TABLE applications ADD COLUMN show_upcoming_to_all BOOLEAN NOT NULL DEFAULT TRUE;
--rollback ALTER TABLE applications DROP COLUMN show_upcoming_to_all;
