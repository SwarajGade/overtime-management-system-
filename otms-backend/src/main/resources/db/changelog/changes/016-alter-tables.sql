--liquibase formatted sql
--changeset otms:016-alter-tables.sql
ALTER TABLE Users
DROP CONSTRAINT chk_users_role;

--rollback DROP TABLE Users_Constraints;