--liquibase formatted sql

--changeset otms:057-outpass-permission-aware-landing

UPDATE applications
SET internal_route = '/outpass',
    updated_at = CURRENT_TIMESTAMP
WHERE code = 'OUTPASS_MANAGEMENT'
  AND internal_route IS DISTINCT FROM '/outpass';

--rollback UPDATE applications
--rollback SET internal_route = '/outpass/dashboard',
--rollback     updated_at = CURRENT_TIMESTAMP
--rollback WHERE code = 'OUTPASS_MANAGEMENT';