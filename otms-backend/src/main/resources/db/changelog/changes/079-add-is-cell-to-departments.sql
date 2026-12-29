--liquibase formatted sql

--changeset otms:XXX-add-is-cell-to-departments

ALTER TABLE departments
ADD COLUMN is_cell BOOLEAN NOT NULL DEFAULT FALSE;

--rollback ALTER TABLE departments DROP COLUMN is_cell;