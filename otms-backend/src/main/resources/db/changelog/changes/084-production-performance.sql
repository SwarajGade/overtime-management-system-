--liquibase formatted sql
--changeset otms:084-production-performance
-- All production tables are additive. Monthly owner assignment is an explicit
-- snapshot: one accountable owner per cell/month; no mid-month split.
CREATE TABLE production_cell_period (
    id BIGSERIAL PRIMARY KEY,
    department_id BIGINT NOT NULL REFERENCES departments(id),
    period_start DATE NOT NULL CHECK (EXTRACT(DAY FROM period_start)=1),
    owner_employee_id BIGINT NOT NULL REFERENCES employees(id),
    owner_name VARCHAR(150) NOT NULL,
    department_code VARCHAR(30) NOT NULL,
    department_name VARCHAR(100) NOT NULL,
    unit VARCHAR(30) NOT NULL,
    comparison_key VARCHAR(60) NOT NULL,
    default_day_target NUMERIC(18,6) NOT NULL CHECK (default_day_target > 0),
    standard_days NUMERIC(8,3) NOT NULL CHECK (standard_days > 0 AND standard_days <= 31),
    minutes_per_day INT NOT NULL CHECK (minutes_per_day BETWEEN 1 AND 1440),
    roster_reviewed BOOLEAN NOT NULL DEFAULT FALSE,
    state VARCHAR(16) NOT NULL DEFAULT 'DRAFT' CHECK (state IN ('DRAFT','QUEUED','CALCULATED','INCOMPLETE','APPROVED','FAILED')),
    revision BIGINT NOT NULL DEFAULT 0,
    created_by BIGINT NOT NULL REFERENCES users(id),
    updated_by BIGINT NOT NULL REFERENCES users(id),
    queued_by BIGINT REFERENCES users(id),
    approved_by BIGINT REFERENCES users(id),
    approved_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(department_id,period_start)
);
CREATE TABLE production_period_actor (
    period_id BIGINT NOT NULL REFERENCES production_cell_period(id),
    user_id BIGINT NOT NULL REFERENCES users(id),
    PRIMARY KEY(period_id,user_id)
);
CREATE TABLE production_purity (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT NOT NULL REFERENCES users(id)
);
CREATE TABLE production_period_purity (
    period_id BIGINT NOT NULL REFERENCES production_cell_period(id),
    purity_id BIGINT NOT NULL REFERENCES production_purity(id),
    code VARCHAR(30) NOT NULL,
    PRIMARY KEY(period_id,purity_id)
);
CREATE TABLE production_period_member (
    period_id BIGINT NOT NULL REFERENCES production_cell_period(id),
    employee_id BIGINT NOT NULL REFERENCES employees(id),
    group_employee_id BIGINT NOT NULL REFERENCES employees(id),
    punch_no VARCHAR(30) NOT NULL,
    employee_name VARCHAR(150) NOT NULL,
    group_name VARCHAR(150) NOT NULL,
    salary NUMERIC(18,2) CHECK (salary >= 0),
    day_target NUMERIC(18,6) NOT NULL CHECK (day_target > 0),
    working_days NUMERIC(8,3) CHECK (working_days >= 0 AND working_days <= 31),
    ot_days NUMERIC(10,4) CHECK (ot_days >= 0),
    paid_days NUMERIC(8,3) CHECK (paid_days >= 0 AND paid_days <= 31),
    available_target NUMERIC(18,6) CHECK (available_target >= 0),
    paid_salary NUMERIC(18,2) CHECK (paid_salary >= 0),
    source_attendance_days INT NOT NULL DEFAULT 0,
    source_missing_punch_days INT NOT NULL DEFAULT 0,
    source_ot_minutes BIGINT NOT NULL DEFAULT 0,
    source_ot_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
    source_ot_unresolved INT NOT NULL DEFAULT 0,
    source_ot_multiple_days INT NOT NULL DEFAULT 0,
    source_checked_at TIMESTAMPTZ,
    PRIMARY KEY(period_id,employee_id)
);
CREATE TABLE production_period_entry (
    period_id BIGINT NOT NULL,
    group_employee_id BIGINT NOT NULL,
    purity_id BIGINT NOT NULL,
    production NUMERIC(18,6) NOT NULL CHECK (production >= 0),
    actual_loss NUMERIC(18,6) NOT NULL CHECK (actual_loss >= 0),
    allowed_wastage NUMERIC(18,6) NOT NULL CHECK (allowed_wastage >= 0),
    wastage_cost NUMERIC(18,2) NOT NULL CHECK (wastage_cost >= 0),
    PRIMARY KEY(period_id,group_employee_id,purity_id),
    FOREIGN KEY(period_id,group_employee_id) REFERENCES production_period_member(period_id,employee_id),
    FOREIGN KEY(period_id,purity_id) REFERENCES production_period_purity(period_id,purity_id)
);
CREATE TABLE production_period_grade (
    period_id BIGINT NOT NULL REFERENCES production_cell_period(id),
    minimum_percentage NUMERIC(18,6) NOT NULL CHECK (minimum_percentage >= 0),
    grade VARCHAR(20) NOT NULL,
    PRIMARY KEY(period_id,minimum_percentage)
);
CREATE TABLE production_group_cash (
    period_id BIGINT NOT NULL,
    group_employee_id BIGINT NOT NULL,
    cash NUMERIC(18,2) NOT NULL,
    PRIMARY KEY(period_id,group_employee_id),
    FOREIGN KEY(period_id,group_employee_id) REFERENCES production_period_member(period_id,employee_id)
);
CREATE TABLE production_calculation_run (
    id BIGSERIAL PRIMARY KEY,
    period_id BIGINT NOT NULL REFERENCES production_cell_period(id),
    input_revision BIGINT NOT NULL,
    requested_by BIGINT NOT NULL REFERENCES users(id),
    complete BOOLEAN NOT NULL,
    message VARCHAR(300) NOT NULL,
    calculated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(period_id,input_revision)
);
CREATE TABLE production_group_result (
    run_id BIGINT NOT NULL REFERENCES production_calculation_run(id),
    group_employee_id BIGINT NOT NULL REFERENCES employees(id),
    group_name VARCHAR(150) NOT NULL,
    member_count INT NOT NULL,
    available_target NUMERIC NOT NULL,
    month_target NUMERIC NOT NULL,
    equivalent_days NUMERIC NOT NULL,
    production NUMERIC NOT NULL,
    actual_loss NUMERIC NOT NULL,
    allowed_wastage NUMERIC NOT NULL,
    paid_salary NUMERIC NOT NULL,
    wastage_cost NUMERIC NOT NULL,
    total_cost NUMERIC NOT NULL,
    performance NUMERIC,
    day_average NUMERIC,
    costing NUMERIC,
    grade VARCHAR(20),
    cash NUMERIC,
    PRIMARY KEY(run_id,group_employee_id)
);
CREATE INDEX idx_production_period_month ON production_cell_period(period_start,department_id);
CREATE INDEX idx_production_period_queue ON production_cell_period(id) WHERE state='QUEUED';
INSERT INTO permissions(code,name,module_code,active) VALUES
 ('PERFORMANCE_PRODUCTION_VIEW','View production performance','PERFORMANCE_REPORTS',TRUE),
 ('PERFORMANCE_CELL_OWNER_MANAGE','Configure cell owner and period','PERFORMANCE_REPORTS',TRUE),
 ('PERFORMANCE_PRODUCTION_UPDATE','Enter reviewed production inputs','PERFORMANCE_REPORTS',TRUE),
 ('PERFORMANCE_CONFIGURATION_MANAGE','Manage production categories and grading','PERFORMANCE_REPORTS',TRUE),
 ('PERFORMANCE_CALCULATION_RUN','Queue production calculation','PERFORMANCE_REPORTS',TRUE),
 ('PERFORMANCE_PRODUCTION_APPROVE','Approve monthly production snapshot','PERFORMANCE_REPORTS',TRUE),
 ('PERFORMANCE_PRODUCTION_EXPORT','Export production reports','PERFORMANCE_REPORTS',TRUE)
ON CONFLICT(code) DO NOTHING;
-- No default permission grants or invented production/grade data.

-- Make the existing launcher available to users explicitly granted production view.
INSERT INTO application_permissions(application_id,permission_id)
SELECT a.id,p.id FROM applications a CROSS JOIN permissions p
WHERE a.code='PERFORMANCE_REPORTS' AND p.code='PERFORMANCE_PRODUCTION_VIEW'
ON CONFLICT DO NOTHING;
