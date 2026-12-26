--liquibase formatted sql

--changeset otms:076-performance-approvals

CREATE TABLE performance_approvals (
    id BIGSERIAL PRIMARY KEY,
    performance_id BIGINT NOT NULL,
    approver_id BIGINT NOT NULL,
    action VARCHAR(30) NOT NULL,
    remarks VARCHAR(1000),
    action_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_performance_approvals_performance
        FOREIGN KEY (performance_id)
        REFERENCES employee_performance(id)
        ON DELETE CASCADE
);