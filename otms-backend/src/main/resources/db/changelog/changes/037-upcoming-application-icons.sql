--liquibase formatted sql
--changeset otms:037-upcoming-application-icons
UPDATE applications SET icon_identifier = 'diamond' WHERE code = 'STONE_TICKETS' AND icon_identifier = 'ticket';
UPDATE applications SET icon_identifier = 'insights' WHERE code = 'DAILY_PRODUCTIVITY' AND icon_identifier = 'today';
UPDATE applications SET icon_identifier = 'planning' WHERE code = 'PPC' AND icon_identifier = 'manufacturing';
UPDATE applications SET icon_identifier = 'inventory' WHERE code = 'METAL_OUTSTANDING' AND icon_identifier = 'manufacturing';
UPDATE applications SET icon_identifier = 'history' WHERE code = 'AUDIT_TRAIL' AND icon_identifier = 'manufacturing';
