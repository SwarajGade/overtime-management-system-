--liquibase formatted sql

--changeset otms:080-performance-evaluation-write

-- NULL identifies pre-existing records which need explicit review before editing.
-- New evaluation records explicitly set revision to zero.
ALTER TABLE employee_performance
    ADD COLUMN revision BIGINT,
    ADD CONSTRAINT chk_employee_performance_revision CHECK (revision >= 0);

-- Separate permissions; existing read grants never acquire write access implicitly.
INSERT INTO permissions (code, name, description, module_code, active)
VALUES
    ('PERFORMANCE_EVALUATION_CREATE', 'Create performance evaluation', 'Create a monthly evaluation draft within workforce scope', 'PERFORMANCE_REPORTS', TRUE),
    ('PERFORMANCE_EVALUATION_UPDATE', 'Update performance evaluation', 'Update an owned draft within workforce scope', 'PERFORMANCE_REPORTS', TRUE),
    ('PERFORMANCE_EVALUATION_SUBMIT', 'Submit performance evaluation', 'Submit an owned evaluation draft for later approval', 'PERFORMANCE_REPORTS', TRUE)
ON CONFLICT (code) DO NOTHING;
