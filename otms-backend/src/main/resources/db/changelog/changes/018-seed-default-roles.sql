--liquibase formatted sql

--changeset otms:018-seed-default-roles

INSERT INTO roles (code,name,description,system_role,active)
VALUES
('SUPER_ADMIN','Super Administrator','Centralized platform administration',TRUE,TRUE),
('ADMIN','Administrator','Administrative business role',TRUE,TRUE),
('SUPERVISOR','Supervisor','Employee and operational supervision',TRUE,TRUE),
('PRODUCTION_MANAGER','Production Manager','Production management responsibilities',TRUE,TRUE),
('GENERAL_MANAGER','General Manager','General management responsibilities',TRUE,TRUE),
('MANAGEMENT','Management','Management responsibilities',TRUE,TRUE);

--rollback DELETE FROM roles WHERE code IN ('SUPER_ADMIN', 'ADMIN', 'SUPERVISOR', 'PRODUCTION_MANAGER', 'GENERAL_MANAGER', 'MANAGEMENT');