--liquibase formatted sql

--changeset otms:081-performance-approval-workflow

-- Supports latest-event checks and deterministic per-evaluation history ordering.
CREATE INDEX IF NOT EXISTS idx_performance_approvals_record_event
    ON performance_approvals (performance_id, id DESC);

-- Do not grant any approval/reopening capability implicitly to read/write roles.
INSERT INTO permissions (code, name, description, module_code, active)
VALUES
    ('PERFORMANCE_EVALUATION_APPROVE', 'Approve performance evaluation', 'Approve another evaluator''s submitted record within workforce scope', 'PERFORMANCE_REPORTS', TRUE),
    ('PERFORMANCE_EVALUATION_REJECT', 'Reject performance evaluation', 'Reject another evaluator''s submitted record within workforce scope', 'PERFORMANCE_REPORTS', TRUE),
    ('PERFORMANCE_EVALUATION_REOPEN', 'Reopen rejected performance evaluation', 'Reopen an owned rejected evaluation for correction with update permission', 'PERFORMANCE_REPORTS', TRUE)
ON CONFLICT (code) DO NOTHING;
