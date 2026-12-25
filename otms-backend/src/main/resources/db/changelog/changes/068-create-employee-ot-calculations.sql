--liquibase formatted sql

--changeset otms:068-create-employee-ot-calculations

CREATE TABLE employee_ot_calculations (

    id BIGSERIAL PRIMARY KEY,

    -- Source references
    employee_id BIGINT NOT NULL,
    attendance_id BIGINT,
    ot_request_item_id BIGINT NOT NULL,
    work_date DATE NOT NULL,

    -- Overtime duration
    approved_ot_minutes INTEGER NOT NULL,
    completed_ot_minutes INTEGER,
    payable_ot_minutes INTEGER,

    -- Salary and calculation snapshots
    monthly_salary NUMERIC(14, 2),
    monthly_working_hours INTEGER NOT NULL DEFAULT 208,
    hourly_rate NUMERIC(14, 6),
    ot_amount NUMERIC(14, 2),

    -- Calculation status
    status VARCHAR(30) NOT NULL
        DEFAULT 'PENDING_ATTENDANCE',

    calculation_reason TEXT,

    -- Calculation timestamps
    calculated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    -- Foreign keys
    CONSTRAINT fk_eoc_employee
        FOREIGN KEY (employee_id)
        REFERENCES employees(id),

    CONSTRAINT fk_eoc_attendance
        FOREIGN KEY (attendance_id)
        REFERENCES employee_attendance(id),

    CONSTRAINT fk_eoc_ot_request_item
        FOREIGN KEY (ot_request_item_id)
        REFERENCES ot_request_items(id),

    -- Prevent duplicate OT calculations
    CONSTRAINT uk_eoc_ot_request_item
        UNIQUE (ot_request_item_id),

    -- Duration validations
    CONSTRAINT chk_eoc_approved_minutes
        CHECK (approved_ot_minutes >= 0),

    CONSTRAINT chk_eoc_completed_minutes
        CHECK (completed_ot_minutes >= 0),

    CONSTRAINT chk_eoc_payable_minutes
        CHECK (
            payable_ot_minutes >= 0
            AND payable_ot_minutes <= approved_ot_minutes
            AND payable_ot_minutes <= completed_ot_minutes
        ),

    -- Financial validations
    CONSTRAINT chk_eoc_monthly_salary
        CHECK (monthly_salary >= 0),

    CONSTRAINT chk_eoc_working_hours
        CHECK (monthly_working_hours > 0),

    CONSTRAINT chk_eoc_hourly_rate
        CHECK (hourly_rate >= 0),

    CONSTRAINT chk_eoc_ot_amount
        CHECK (ot_amount >= 0),

    -- Allowed calculation statuses
    CONSTRAINT chk_eoc_status
        CHECK (
            status IN (
                'PENDING_ATTENDANCE',
                'PENDING_VERIFICATION',
                'PENDING_SALARY',
                'CALCULATED',
                'FAILED',
                'CANCELLED',
                'LOCKED'
            )
        ),

    -- Ensure completed calculations contain required data
    CONSTRAINT chk_eoc_calculated_data
        CHECK (
            status NOT IN ('CALCULATED', 'LOCKED')
            OR (
                attendance_id IS NOT NULL
                AND completed_ot_minutes IS NOT NULL
                AND payable_ot_minutes IS NOT NULL
                AND monthly_salary IS NOT NULL
                AND hourly_rate IS NOT NULL
                AND ot_amount IS NOT NULL
                AND calculated_at IS NOT NULL
            )
        )
);

-- Employee-wise monthly OT reports
CREATE INDEX idx_eoc_employee_work_date
    ON employee_ot_calculations(employee_id, work_date);

-- Date-wise OT reports
CREATE INDEX idx_eoc_work_date
    ON employee_ot_calculations(work_date);

-- Status-based filtering
CREATE INDEX idx_eoc_status_work_date
    ON employee_ot_calculations(status, work_date);

-- Attendance-based recalculation
CREATE INDEX idx_eoc_attendance
    ON employee_ot_calculations(attendance_id);

--rollback DROP TABLE employee_ot_calculations;