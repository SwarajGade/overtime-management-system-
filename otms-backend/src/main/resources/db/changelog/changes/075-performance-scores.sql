--liquibase formatted sql

--changeset otms:075-performance-scores

CREATE TABLE performance_scores (
    id BIGSERIAL PRIMARY KEY,
    performance_id BIGINT NOT NULL,
    criteria_id BIGINT NOT NULL,
    norm_value NUMERIC(10, 2),
    achieved_value NUMERIC(10, 2),
    marks NUMERIC(10, 2) NOT NULL DEFAULT 0,
    scored_marks NUMERIC(10, 2) NOT NULL DEFAULT 0,
    remarks VARCHAR(500),

    CONSTRAINT fk_performance_scores_performance
        FOREIGN KEY (performance_id)
        REFERENCES employee_performance(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_performance_scores_criteria
        FOREIGN KEY (criteria_id)
        REFERENCES performance_criteria(id),

    CONSTRAINT uk_performance_scores_criteria
        UNIQUE (performance_id, criteria_id)
);