--liquibase formatted sql
--changeset otms:083-performance-reporting-hierarchy

-- No new reporting-user assignment table. Existing assignments are authoritative.
-- Role-pair rules apply ONLY to inherited Performance reads, not other modules.
CREATE TABLE performance_reporting_role_rules (
    parent_role_id BIGINT NOT NULL REFERENCES roles(id),
    child_role_id BIGINT NOT NULL REFERENCES roles(id),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (parent_role_id, child_role_id),
    CONSTRAINT chk_performance_reporting_distinct_roles CHECK (parent_role_id <> child_role_id)
);

-- Fail closed: a database administrator must explicitly adapt the existing
-- ReportingHierarchyRepository table/query to this view after reviewing it.
CREATE VIEW performance_reporting_edges AS
SELECT CAST(NULL AS BIGINT) AS parent_user_id,
       CAST(NULL AS BIGINT) AS child_user_id
WHERE FALSE;

-- A reporting edge is usable only if both users are active and have a currently
-- active role pair with an explicit rule. Multiple roles and duplicate edges
-- do not double-count anything. Never derive reporting edges from role alone.
CREATE VIEW performance_authorized_reporting_edges AS
SELECT DISTINCT edge.parent_user_id, edge.child_user_id
FROM performance_reporting_edges edge
JOIN users parent_u ON parent_u.id = edge.parent_user_id AND parent_u.active = TRUE
JOIN users child_u ON child_u.id = edge.child_user_id AND child_u.active = TRUE
WHERE parent_u.id <> child_u.id
  AND EXISTS (
    SELECT 1
    FROM user_roles parent_ur
    JOIN roles parent_r ON parent_r.id = parent_ur.role_id AND parent_r.active = TRUE
    JOIN performance_reporting_role_rules rr ON rr.parent_role_id = parent_r.id AND rr.active = TRUE
    JOIN user_roles child_ur ON child_ur.role_id = rr.child_role_id
    JOIN roles child_r ON child_r.id = child_ur.role_id AND child_r.active = TRUE
    WHERE parent_ur.user_id = parent_u.id AND child_ur.user_id = child_u.id
  );

INSERT INTO permissions (code, name, description, module_code, active)
VALUES
 ('PERFORMANCE_HIERARCHY_VIEW', 'View reporting hierarchy performance',
  'Permits inherited read-only Performance visibility for explicitly assigned descendant employees through enabled role pairs', 'PERFORMANCE_REPORTS', TRUE),
 ('PERFORMANCE_SCOPE_ALL', 'View all company performance',
  'Permits global Performance reads only; does not grant employee evaluation or approval writes', 'PERFORMANCE_REPORTS', TRUE)
ON CONFLICT (code) DO NOTHING;

-- No automatic permission grants, role mappings, or example production data.
