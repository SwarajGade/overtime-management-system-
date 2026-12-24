--liquibase formatted sql

--changeset otms:066-create-outpass-number-sequence

CREATE SEQUENCE IF NOT EXISTS outpass_number_seq
    AS BIGINT
    START WITH 1
    INCREMENT BY 1
    MINVALUE 1
    NO CYCLE;