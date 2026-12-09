--liquibase formatted sql

--changeset otms:009-temporary-passwords
ALTER TABLE users
    ADD COLUMN password_change_required BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN credential_version UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000000';
