--liquibase formatted sql

--changeset otms:065-add-outpass-number-prefix

-- Add number prefix to outpass type configuration.
ALTER TABLE outpass_types
ADD COLUMN number_prefix VARCHAR(10)
NOT NULL DEFAULT 'OP';

-- Restrict supported number prefixes.
ALTER TABLE outpass_types
ADD CONSTRAINT chk_outpass_type_number_prefix
CHECK (number_prefix IN ('OP', 'GP'));

-- Create independent sequence for gold and stones passes.
CREATE SEQUENCE gold_pass_number_seq
    AS BIGINT
    START WITH 1
    INCREMENT BY 1
    MINVALUE 1
    NO CYCLE;