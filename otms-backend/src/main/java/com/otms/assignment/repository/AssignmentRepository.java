package com.otms.assignment.repository;

import com.otms.assignment.dto.DepartmentAssignmentResponse;
import com.otms.assignment.dto.SupervisorAssignmentResponse;

import lombok.RequiredArgsConstructor;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class AssignmentRepository {

        private final NamedParameterJdbcTemplate jdbc;

        public Optional<String> findUsername(Long userId) {

                return jdbc.query("""
                                SELECT username
                                FROM users
                                WHERE id = :userId
                                """,
                                Map.of("userId", userId),
                                (rs, rowNum) -> rs.getString("username")).stream().findFirst();
        }

        public Optional<Long> findUserId(String username) {

                return jdbc.query("""
                                SELECT id
                                FROM users
                                WHERE username = :username
                                """,
                                Map.of("username", username),
                                (rs, rowNum) -> rs.getLong("id")).stream().findFirst();
        }

        public Optional<Long> findEmployeeIdForUser(Long userId) {
                return jdbc.query("SELECT employee_id FROM users WHERE id = :userId AND employee_id IS NOT NULL",
                                Map.of("userId", userId), (rs, rowNum) -> rs.getLong("employee_id"))
                                .stream().findFirst();
        }

        public boolean hasDepartment(
                        Long userId,
                        Long departmentId) {

                return Boolean.TRUE.equals(
                                jdbc.queryForObject("""
                                                SELECT EXISTS (
                                                    SELECT 1
                                                    FROM user_departments ud
                                                    JOIN departments d
                                                        ON d.id = ud.department_id
                                                    WHERE ud.user_id = :userId
                                                      AND ud.department_id = :departmentId
                                                      AND d.active = TRUE
                                                )
                                                """,
                                                Map.of(
                                                                "userId", userId,
                                                                "departmentId", departmentId),
                                                Boolean.class));
        }

        public int assignDepartment(
                        Long userId,
                        Long departmentId) {

                return jdbc.update("""
                                INSERT INTO user_departments (
                                    user_id,
                                    department_id
                                )
                                VALUES (
                                    :userId,
                                    :departmentId
                                )
                                ON CONFLICT (user_id, department_id)
                                DO NOTHING
                                """,
                                Map.of(
                                                "userId", userId,
                                                "departmentId", departmentId));
        }

        public int removeDepartment(
                        Long userId,
                        Long departmentId) {

                return jdbc.update("""
                                DELETE FROM user_departments
                                WHERE user_id = :userId
                                  AND department_id = :departmentId
                                """,
                                Map.of(
                                                "userId", userId,
                                                "departmentId", departmentId));
        }

        public boolean hasEmployeesInDepartment(
                        Long supervisorId,
                        Long departmentId) {

                return Boolean.TRUE.equals(
                                jdbc.queryForObject("""
                                                SELECT EXISTS (
                                                    SELECT 1
                                                    FROM supervisor_employees se
                                                    JOIN employees e
                                                        ON e.id = se.employee_id
                                                    WHERE se.supervisor_id = :supervisorId
                                                      AND e.department_id = :departmentId
                                                )
                                                """,
                                                Map.of(
                                                                "supervisorId", supervisorId,
                                                                "departmentId", departmentId),
                                                Boolean.class));
        }

        public int assignEmployees(
                        Long supervisorId,
                        List<Long> employeeIds) {

                return jdbc.update("""
                                INSERT INTO supervisor_employees (
                                    supervisor_id,
                                    employee_id
                                )
                                SELECT
                                    :supervisorId,
                                    e.id
                                FROM employees e
                                WHERE e.id IN (:employeeIds)
                                ORDER BY e.id
                                ON CONFLICT (employee_id)
                                DO NOTHING
                                """,
                                Map.of(
                                                "supervisorId", supervisorId,
                                                "employeeIds", employeeIds));
        }

        public int removeEmployee(
                        Long supervisorId,
                        Long employeeId) {

                return jdbc.update("""
                                DELETE FROM supervisor_employees
                                WHERE supervisor_id = :supervisorId
                                  AND employee_id = :employeeId
                                """,
                                Map.of(
                                                "supervisorId", supervisorId,
                                                "employeeId", employeeId));
        }

        public int removeEmployeeAssignment(Long employeeId) {

                return jdbc.update("""
                                DELETE FROM supervisor_employees
                                WHERE employee_id = :employeeId
                                """,
                                Map.of("employeeId", employeeId));
        }

        public boolean hasEmployee(
                        Long supervisorId,
                        Long employeeId) {

                return Boolean.TRUE.equals(
                                jdbc.queryForObject("""
                                                SELECT EXISTS (
                                                    SELECT 1
                                                    FROM effective_employee_supervision
                                                    WHERE supervisor_id = :supervisorId
                                                      AND employee_id = :employeeId
                                                )
                                                """,
                                                Map.of(
                                                                "supervisorId", supervisorId,
                                                                "employeeId", employeeId),
                                                Boolean.class));
        }

        public boolean hasEmployeeSupervision(
                        Long userId,
                        Long employeeId) {

                return hasEmployee(userId, employeeId);
        }

        public boolean hasEmployeeSupervision(
                        Long userId,
                        Long employeeId,
                        Long departmentId) {

                return Boolean.TRUE.equals(
                                jdbc.queryForObject("""
                                                SELECT EXISTS (
                                                    SELECT 1
                                                    FROM effective_employee_supervision
                                                    WHERE supervisor_id = :userId
                                                      AND employee_id = :employeeId
                                                      AND department_id = :departmentId
                                                )
                                                """,
                                                Map.of(
                                                                "userId", userId,
                                                                "employeeId", employeeId,
                                                                "departmentId", departmentId),
                                                Boolean.class));
        }

        public List<Long> findEffectiveEmployeeIds(Long userId) {

                return jdbc.queryForList("""
                                SELECT employee_id
                                FROM effective_employee_supervision
                                WHERE supervisor_id = :userId
                                ORDER BY employee_id
                                """,
                                Map.of("userId", userId),
                                Long.class);
        }

        public boolean managesUser(
                        Long managerId,
                        Long subordinateId,
                        Long departmentId) {

                return Boolean.TRUE.equals(
                                jdbc.queryForObject("""
                                                SELECT EXISTS (
                                                    SELECT 1
                                                    FROM reporting_team_members
                                                    WHERE manager_user_id = :managerId
                                                      AND subordinate_user_id = :subordinateId
                                                      AND department_id = :departmentId
                                                )
                                                """,
                                                Map.of(
                                                                "managerId", managerId,
                                                                "subordinateId", subordinateId,
                                                                "departmentId", departmentId),
                                                Boolean.class));
        }

        public List<DepartmentAssignmentResponse> findDepartmentAssignments(Long userId) {

                return jdbc.query("""
                                SELECT
                                    ud.user_id,
                                    u.username,
                                    d.id AS department_id,
                                    d.code AS department_code,
                                    d.name AS department_name,
                                    ud.assigned_at
                                FROM user_departments ud
                                JOIN users u ON u.id = ud.user_id
                                JOIN departments d ON d.id = ud.department_id
                                WHERE ud.user_id = :userId
                                ORDER BY d.name, d.id
                                """,
                                Map.of("userId", userId),
                                (rs, rowNum) -> new DepartmentAssignmentResponse(
                                                rs.getLong("user_id"),
                                                rs.getString("username"),
                                                rs.getLong("department_id"),
                                                rs.getString("department_code"),
                                                rs.getString("department_name"),
                                                rs.getObject(
                                                                "assigned_at",
                                                                OffsetDateTime.class).toInstant()));
        }

        public List<SupervisorAssignmentResponse> findSupervisorAssignments(Long supervisorId) {

                return jdbc.query("""
                                SELECT
                                    se.supervisor_id,
                                    u.username,
                                    e.id AS employee_id,
                                    e.employee_code,
                                    e.full_name,
                                    d.id AS department_id,
                                    d.name AS department_name,
                                    se.assigned_at
                                FROM supervisor_employees se
                                JOIN users u ON u.id = se.supervisor_id
                                JOIN employees e ON e.id = se.employee_id
                                JOIN departments d ON d.id = e.department_id
                                WHERE se.supervisor_id = :supervisorId
                                ORDER BY e.employee_code
                                """,
                                Map.of("supervisorId", supervisorId),
                                (rs, rowNum) -> new SupervisorAssignmentResponse(
                                                rs.getLong("supervisor_id"),
                                                rs.getString("username"),
                                                rs.getLong("employee_id"),
                                                rs.getString("employee_code"),
                                                rs.getString("full_name"),
                                                rs.getLong("department_id"),
                                                rs.getString("department_name"),
                                                rs.getObject(
                                                                "assigned_at",
                                                                OffsetDateTime.class).toInstant()));
        }

        public List<Long> findAssignedDepartmentIds(Long userId) {
                return jdbc.queryForList("""
                                SELECT ud.department_id
                                FROM user_departments ud
                                JOIN departments d ON d.id = ud.department_id
                                WHERE ud.user_id = :userId
                                  AND d.active = TRUE
                                """,
                                Map.of("userId", userId),
                                Long.class);
        }
}
