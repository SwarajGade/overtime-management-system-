# Performance removal review

Branch: `feature/overtime-calculation`. Baseline: `4ba761e`, immediately before `fbabc53`.

The only backend additions in `fbabc53` are Liquibase changesets 072–078. No `com/otms/performance` package exists in this checkout. Existing overtime production approval code is unrelated. Migrations 036 and permissions `PERFORMANCE_COSTING` and `PERFORMANCE_EMPLOYEE` predate the new module.

The frontend files added by `fbabc53` were removed. Its modifications to router, sidebar, performance landing page, and performance configuration were restored to the parent commit, retaining the older costing and employee report routes. No backend Java files were changed. The three pre-existing local configuration edits were preserved.

Database objects introduced by 073–077: `performance_criteria`, `employee_performance`, `performance_scores`, and `performance_approvals`, with their contained foreign keys, indexes, and sequences. Permission 072/078: `PERFORMANCE_SUMMARY_VIEW` and its role mappings. The separate SQL file is for review only. No production performance tables or dummy records exist in this checkout's migrations. The listed 084 migration is absent.

Changesets 072–078 remain intact in the master changelog because their deployment status is unknown. A forward cleanup migration must be added after deployment scope and local `DATABASECHANGELOG` state are confirmed. The review SQL must not be run independently against a Liquibase-managed database without that migration plan. No database operation was executed. Dummy data deletion SQL remains pending a schema and live record dependency review; the named prefixes are absent from tracked source.

Frontend `npm run build` passed. Backend `mvnw.cmd clean test` could not resolve the Maven parent POM because the local `.m2` lock file was inaccessible. Backend packaging and runtime checks remain pending.

Recovery: extract `../cleanup-backup-20261227.zip` into the repository root to restore affected files, or restore the frontend files from `fbabc53`. Apply `../cleanup-local-changes.patch` only if the original three local edits are lost. No commit was made.
