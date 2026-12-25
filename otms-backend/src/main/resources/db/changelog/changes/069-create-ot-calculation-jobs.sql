--liquibase formatted sql

--changeset otms:069-create-ot-calculation-jobs

CREATE TABLE ot_calculation_jobs (

    id BIGSERIAL PRIMARY KEY,

    -- Employee and date to process
    employee_id BIGINT NOT NULL,
    work_date DATE NOT NULL,

    -- Job processing status
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',

    -- Source of calculation request
    trigger_source VARCHAR(40) NOT NULL,

    -- Retry management
    retry_count INTEGER NOT NULL DEFAULT 0,
    max_retries INTEGER NOT NULL DEFAULT 3,

    next_retry_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    error_message TEXT,

    -- Prevent losing changes during processing
    job_version BIGINT NOT NULL DEFAULT 1,

    -- Processing timestamps
    locked_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    -- Foreign key
    CONSTRAINT fk_ocj_employee
        FOREIGN KEY (employee_id)
        REFERENCES employees(id),

    -- One reusable job per employee and date
    CONSTRAINT uk_ocj_employee_work_date
        UNIQUE (employee_id, work_date),

    -- Job status validation
    CONSTRAINT chk_ocj_status
        CHECK (
            status IN (
                'PENDING',
                'PROCESSING',
                'COMPLETED',
                'FAILED'
            )
        ),

    -- Trigger source validation
    CONSTRAINT chk_ocj_trigger_source
        CHECK (
            trigger_source IN (
                'ATTENDANCE_IMPORT',
                'ATTENDANCE_UPDATE',
                'OT_APPROVAL',
                'OT_UPDATE',
                'OT_CANCELLATION',
                'SALARY_UPDATE',
                'MANUAL_RECALCULATION',
                'HISTORICAL_BACKFILL'
            )
        ),

    -- Retry validations
    CONSTRAINT chk_ocj_retry_count
        CHECK (retry_count >= 0),

    CONSTRAINT chk_ocj_max_retries
        CHECK (max_retries > 0),

    CONSTRAINT chk_ocj_job_version
        CHECK (job_version > 0)
);

-- Fetch eligible pending jobs efficiently
CREATE INDEX idx_ocj_pending_jobs
    ON ot_calculation_jobs(next_retry_at, id)
    WHERE status = 'PENDING';

-- Recover interrupted background jobs
CREATE INDEX idx_ocj_processing_jobs
    ON ot_calculation_jobs(locked_at)
    WHERE status = 'PROCESSING';

-- Failed job monitoring
CREATE INDEX idx_ocj_failed_jobs
    ON ot_calculation_jobs(updated_at)
    WHERE status = 'FAILED';

--rollback DROP TABLE ot_calculation_jobs;
