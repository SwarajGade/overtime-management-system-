--liquibase formatted sql

--changeset otms:074-employee-performance

CREATE TABLE employee_performance (
    id BIGSERIAL PRIMARY KEY,
    employee_id BIGINT NOT NULL,
    department_id BIGINT,
    performance_month INTEGER NOT NULL,
    performance_year INTEGER NOT NULL,
    quarter VARCHAR(10),
    total_marks NUMERIC(10, 2) NOT NULL DEFAULT 0,
    scored_marks NUMERIC(10, 2) NOT NULL DEFAULT 0,
    percentage NUMERIC(10, 2) NOT NULL DEFAULT 0,
    grade VARCHAR(50),
    remarks TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    created_by BIGINT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by BIGINT,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uk_employee_performance_period
        UNIQUE (employee_id, performance_month, performance_year)
);