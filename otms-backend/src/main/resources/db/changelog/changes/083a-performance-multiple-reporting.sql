--liquibase formatted sql
--changeset otms:083a-performance-multiple-reporting

-- Forward-only change: keep released 083 byte-for-byte unchanged.
-- Different users with the same active role may report to one another,
-- but only with an explicitly configured role pair AND a verified user edge.
-- Self-user edges are already excluded by performance_authorized_reporting_edges.
-- Reachable authorized cycles fail closed in PerformanceReadSql.
-- The composite primary key still prevents duplicate role pairs.
ALTER TABLE performance_reporting_role_rules
    DROP CONSTRAINT chk_performance_reporting_distinct_roles;

-- No automatic creation of same-role rules, no assignment changes, no grants.
