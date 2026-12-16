--liquibase formatted sql

--changeset otms:020-migrate-existing-user-roles

--preconditions onFail:HALT onError:HALT
--precondition-sql-check expectedResult:0 SELECT COUNT(*) FROM users u LEFT JOIN roles r ON r.code = CAST(u.role AS TEXT) WHERE r.id IS NULL

INSERT INTO user_roles (
    user_id,
    role_id
)
SELECT
    u.id,
    r.id
FROM users u
JOIN roles r
    ON r.code = CAST(u.role AS TEXT)
ON CONFLICT (user_id, role_id)
DO NOTHING;