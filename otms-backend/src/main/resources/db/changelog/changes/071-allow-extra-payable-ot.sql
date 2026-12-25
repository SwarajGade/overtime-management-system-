--liquibase formatted sql
--changeset otms:071-allow-extra-payable-ot

ALTER TABLE employee_ot_calculations
    DROP CONSTRAINT chk_eoc_payable_minutes;

ALTER TABLE employee_ot_calculations
    ADD CONSTRAINT chk_eoc_payable_minutes
    CHECK (
        payable_ot_minutes >= 0
        AND payable_ot_minutes <= completed_ot_minutes
    );