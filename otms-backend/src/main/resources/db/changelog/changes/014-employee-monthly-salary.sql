--liquibase formatted sql

--changeset otms:014-employee-monthly-salary
ALTER TABLE employees ADD COLUMN monthly_salary_inr NUMERIC(12, 2);
ALTER TABLE employees ADD CONSTRAINT chk_employees_monthly_salary_inr
    CHECK (monthly_salary_inr IS NULL OR monthly_salary_inr >= 0);

--rollback ALTER TABLE employees DROP CONSTRAINT chk_employees_monthly_salary_inr;
--rollback ALTER TABLE employees DROP COLUMN monthly_salary_inr;
