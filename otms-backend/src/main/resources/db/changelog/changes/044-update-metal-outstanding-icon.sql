--liquibase formatted sql

--changeset otms:044-update-metal-outstanding-icon

UPDATE applications
SET icon_identifier = 'gold_bars'
WHERE code = 'METAL_OUTSTANDING';

--rollback UPDATE applications SET icon_identifier = 'manufacturing' WHERE code = 'METAL_OUTSTANDING';