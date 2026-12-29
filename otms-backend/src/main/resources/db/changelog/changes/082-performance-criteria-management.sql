--liquibase formatted sql

--changeset otms:082-performance-criteria-management

-- Legacy criteria retain their existing configuration and start at revision 0.
-- Actor columns remain NULL for rows whose original author is not known.
ALTER TABLE performance_criteria
    ADD COLUMN revision BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN created_by BIGINT REFERENCES users(id),
    ADD COLUMN updated_by BIGINT REFERENCES users(id),
    ADD CONSTRAINT chk_performance_criteria_revision CHECK (revision >= 0);

INSERT INTO permissions (code, name, description, module_code, active)
VALUES ('PERFORMANCE_CRITERIA_MANAGE', 'Manage performance criteria',
        'Manage global evaluation criteria configuration; does not grant employee evaluation or approval writes',
        'PERFORMANCE_REPORTS', TRUE)
ON CONFLICT (code) DO NOTHING;
