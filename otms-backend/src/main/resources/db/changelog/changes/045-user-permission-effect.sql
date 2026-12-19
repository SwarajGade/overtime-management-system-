--liquibase formatted sql

--changeset otms:045-user-permission-effect

ALTER TABLE user_permissions
ADD COLUMN effect VARCHAR(10) NOT NULL DEFAULT 'GRANT';

ALTER TABLE user_permissions
ADD CONSTRAINT chk_user_permissions_effect
CHECK (effect = 'GRANT');

--rollback ALTER TABLE user_permissions DROP CONSTRAINT chk_user_permissions_effect;
--rollback ALTER TABLE user_permissions DROP COLUMN effect;