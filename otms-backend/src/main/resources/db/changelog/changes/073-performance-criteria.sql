--liquibase formatted sql

--changeset otms:073-performance-criteria

CREATE TABLE performance_criteria (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    description VARCHAR(500),
    unit VARCHAR(50),
    default_norm NUMERIC(10, 2),
    maximum_marks NUMERIC(10, 2) NOT NULL,
    calculation_type VARCHAR(50),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);