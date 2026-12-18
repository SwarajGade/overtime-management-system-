--liquibase formatted sql
--changeset otms:040-user-permissions
CREATE TABLE user_permissions (
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  permission_id BIGINT NOT NULL REFERENCES permissions(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, permission_id)
);
CREATE INDEX idx_user_permissions_permission ON user_permissions(permission_id);
--rollback DROP TABLE user_permissions;
