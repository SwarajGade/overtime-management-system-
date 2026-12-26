--liquibase formatted sql

--changeset otms:077-performance-data-integrity

-- =====================================================
-- 1. Employee Performance Foreign Keys
-- =====================================================

ALTER TABLE employee_performance
    ADD CONSTRAINT fk_employee_performance_employee
        FOREIGN KEY (employee_id)
        REFERENCES employees(id);

ALTER TABLE employee_performance
    ADD CONSTRAINT fk_employee_performance_department
        FOREIGN KEY (department_id)
        REFERENCES departments(id);

ALTER TABLE employee_performance
    ADD CONSTRAINT fk_employee_performance_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(id);

ALTER TABLE employee_performance
    ADD CONSTRAINT fk_employee_performance_updated_by
        FOREIGN KEY (updated_by)
        REFERENCES users(id);


-- =====================================================
-- 2. Performance Approval Foreign Keys
-- =====================================================

ALTER TABLE performance_approvals
    ADD CONSTRAINT fk_performance_approvals_approver
        FOREIGN KEY (approver_id)
        REFERENCES users(id);


-- =====================================================
-- 3. Performance Period Validation
-- =====================================================

ALTER TABLE employee_performance
    ADD CONSTRAINT chk_employee_performance_month
        CHECK (performance_month BETWEEN 1 AND 12);

ALTER TABLE employee_performance
    ADD CONSTRAINT chk_employee_performance_year
        CHECK (performance_year > 0);


-- =====================================================
-- 4. Employee Performance Marks Validation
-- =====================================================

ALTER TABLE employee_performance
    ADD CONSTRAINT chk_employee_performance_total_marks
        CHECK (total_marks >= 0);

ALTER TABLE employee_performance
    ADD CONSTRAINT chk_employee_performance_scored_marks
        CHECK (
            scored_marks >= 0
            AND scored_marks <= total_marks
        );

ALTER TABLE employee_performance
    ADD CONSTRAINT chk_employee_performance_percentage
        CHECK (percentage BETWEEN 0 AND 100);


-- =====================================================
-- 5. Performance Criteria Validation
-- =====================================================

ALTER TABLE performance_criteria
    ADD CONSTRAINT chk_performance_criteria_maximum_marks
        CHECK (maximum_marks >= 0);


-- =====================================================
-- 6. Performance Scores Validation
-- =====================================================

ALTER TABLE performance_scores
    ADD CONSTRAINT chk_performance_scores_marks
        CHECK (marks >= 0);

ALTER TABLE performance_scores
    ADD CONSTRAINT chk_performance_scores_scored_marks
        CHECK (
            scored_marks >= 0
            AND scored_marks <= marks
        );


-- =====================================================
-- 7. Performance Query Indexes
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_employee_performance_period
    ON employee_performance (
        performance_year,
        performance_month
    );

CREATE INDEX IF NOT EXISTS idx_employee_performance_department_period
    ON employee_performance (
        department_id,
        performance_year,
        performance_month
    );

CREATE INDEX IF NOT EXISTS idx_performance_approvals_performance
    ON performance_approvals (
        performance_id,
        action_at
    );

CREATE INDEX IF NOT EXISTS idx_performance_scores_criteria
    ON performance_scores (criteria_id);