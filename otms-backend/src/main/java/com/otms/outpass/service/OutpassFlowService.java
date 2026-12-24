package com.otms.outpass.service;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import javax.imageio.ImageIO;

import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.MultiFormatWriter;
import com.google.zxing.common.BitMatrix;
import com.otms.assignment.repository.AssignmentRepository;
import com.otms.assignment.service.AssignmentAccessService;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.outpass.controller.OutpassFlowController.CheckpointRequest;
import com.otms.outpass.controller.OutpassFlowController.IssueRequest;
import com.otms.outpass.dto.GateScanRequest;
import com.otms.outpass.enums.OutpassNumberPrefix;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OutpassFlowService {
    private final JdbcTemplate jdbc;
    private final AssignmentAccessService access;
    private final AssignmentRepository assignments;
    private final AuthorizationService authorization;
    private final OutpassNumberGenerator outpassNumberGenerator;

    private static final String DETAIL = """
            select r.id, r.pass_number as "passNumber", r.employee_id as "employeeId",
            e.designation as "designation", issuer.full_name as "issuedByName",
              e.employee_code as "employeeCode", e.full_name as "employeeName",
              r.department_id as "departmentId", d.name as "departmentName",
              r.pass_type_name as "passTypeName", r.movement_type as "movementType",
              r.color_code as "colorCode", r.allowed_minutes as "allowedMinutes",
              r.approval_required as "approvalRequired", r.verification_required as "verificationRequired",
              r.return_required as "returnRequired", r.reason, r.status,
              r.issued_at as "issuedAt", r.approved_at as "approvedAt",
              r.checked_at as "checkedAt", r.out_at as "outAt", r.in_at as "inAt",
              r.expected_return_at as "expectedReturnAt",
              case when r.out_at is not null and r.in_at is not null
                then floor(extract(epoch from (r.in_at-r.out_at))/60)::integer end as "actualMinutes",
              case when r.expected_return_at is not null and r.out_at is not null
                then greatest(0, floor(extract(epoch from (coalesce(r.in_at, current_timestamp)-r.expected_return_at))/60)::integer)
                end as "overdueMinutes"
            from outpass_requests r join employees e on e.id=r.employee_id
            join departments d on d.id=r.department_id
            join users issuer on issuer.id = r.issued_by
            """;

    public List<Map<String, Object>> employees(String search) {

        authorization.requirePermission(
                PermissionCodes.OUTPASS_REQUEST_CREATE);

        Long actor = access.getCurrentUserId();

        String term = "%" + search.trim() + "%";

        return jdbc.queryForList("""
                SELECT
                    e.id,
                    e.employee_code AS "employeeCode",
                    e.full_name AS "fullName",
                    d.name AS "departmentName"

                FROM employees e

                JOIN departments d
                    ON d.id = e.department_id

                WHERE e.active = TRUE

                  AND d.active = TRUE

                  AND (
                      e.employee_code ILIKE ?
                      OR e.full_name ILIKE ?
                  )

                  AND (
                      ?

                      OR EXISTS (
                          SELECT 1
                          FROM effective_employee_supervision s
                          WHERE s.supervisor_id = ?
                            AND s.employee_id = e.id
                            AND s.department_id = e.department_id
                      )

                      OR EXISTS (
                          SELECT 1
                          FROM user_departments ud
                          WHERE ud.user_id = ?
                            AND ud.department_id = e.department_id
                      )
                  )

                ORDER BY e.full_name, e.id

                LIMIT 50
                """,
                term,
                term,
                isGlobal(),
                actor,
                actor);
    }

    public List<Map<String, Object>> requests(String status, int page, LocalDate fromDate, LocalDate toDate,
            String employeeCode) {
        authorization.requireAnyPermission(PermissionCodes.OUTPASS_REQUEST_VIEW, PermissionCodes.OUTPASS_APPROVE,
                PermissionCodes.OUTPASS_VERIFY, PermissionCodes.OUTPASS_GATE);
        return queryRequests(status, page, fromDate, toDate, employeeCode, isGlobal() || hasOperationScope());
    }

    public List<Map<String, Object>> report(LocalDate fromDate, LocalDate toDate, String employeeCode, int page) {
        authorization.requirePermission(PermissionCodes.OUTPASS_REPORT_VIEW);
        return queryRequests(null, page, fromDate, toDate, employeeCode, isGlobal() ||
                authorization.hasPermission(PermissionCodes.OUTPASS_REPORT_SCOPE_ALL));
    }

    private List<Map<String, Object>> queryRequests(String status, int page, LocalDate fromDate, LocalDate toDate,
            String employeeCode, boolean global) {
        if (page < 0) {
            throw new BusinessException("Page must be zero or greater");
        }
        if (fromDate != null && toDate != null
                && (fromDate.isAfter(toDate) || ChronoUnit.DAYS.between(fromDate, toDate) > 365)) {
            throw new BusinessException("Invalid report date range");
        }
        Long actor = access.getCurrentUserId();
        return jdbc.queryForList(
                DETAIL + """
                        where (?::varchar is null or r.status=?)
                          and (?::date is null or (r.out_at at time zone 'Asia/Kolkata')::date >= ?::date)
                          and (?::date is null or (r.out_at at time zone 'Asia/Kolkata')::date <= ?::date)
                          and (?::varchar is null or e.employee_code ilike ?)
                          and
                          (? or exists (select 1 from user_departments ud where ud.user_id=? and ud.department_id=r.department_id)
                            OR EXISTS (SELECT 1 FROM effective_employee_supervision s WHERE s.supervisor_id = ? AND s.employee_id = r.employee_id AND s.department_id = r.department_id))
                        order by r.issued_at desc, r.id desc limit 50 offset ?
                        """,
                status, status, fromDate, fromDate, toDate, toDate,
                employeeCode == null || employeeCode.isBlank() ? null : employeeCode,
                employeeCode == null || employeeCode.isBlank() ? null : employeeCode,
                global, actor, actor, page * 50);
    }

    public byte[] export(LocalDate fromDate, LocalDate toDate, String employeeCode) {
        authorization.requirePermission(PermissionCodes.OUTPASS_REPORT_EXPORT);
        if (fromDate == null || toDate == null) {
            throw new BusinessException("Report dates are required");
        }
        try (var book = new XSSFWorkbook(); var output = new ByteArrayOutputStream()) {
            var sheet = book.createSheet("Outpass movements");
            String[] columns = { "Pass Number", "Employee Code", "Employee Name", "Department", "Pass Type",
                    "Movement", "Allowed Minutes", "OUT", "IN", "Expected Return", "Actual Minutes",
                    "Overdue Minutes", "Status", "Reason" };
            var header = sheet.createRow(0);
            for (int i = 0; i < columns.length; i++)
                header.createCell(i).setCellValue(columns[i]);
            String[] fields = { "passNumber", "employeeCode", "employeeName", "departmentName", "passTypeName",
                    "movementType", "allowedMinutes", "outAt", "inAt", "expectedReturnAt", "actualMinutes",
                    "overdueMinutes", "status", "reason" };
            int rowIndex = 1;
            for (int page = 0; page < 200; page++) {
                var items = queryRequests(null, page, fromDate, toDate, employeeCode, isGlobal() ||
                        authorization.hasPermission(PermissionCodes.OUTPASS_REPORT_SCOPE_ALL));
                for (var item : items) {
                    var row = sheet.createRow(rowIndex++);
                    for (int i = 0; i < fields.length; i++) {
                        Object value = item.get(fields[i]);
                        row.createCell(i).setCellValue(value == null ? ""
                                : value instanceof Timestamp timestamp
                                        ? timestamp.toInstant().atZone(ZoneId.of("Asia/Kolkata"))
                                                .format(DateTimeFormatter.ofPattern("uuuu-MM-dd HH:mm:ss"))
                                        : value.toString());
                    }
                }
                if (items.size() < 50)
                    break;
                if (page == 199)
                    throw new BusinessException("Report exceeds 10,000 rows. Narrow the date range.");
            }
            book.write(output);
            return output.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Could not create outpass report", e);
        }
    }

    public Map<String, Object> request(Long id) {
        authorization.requireAnyPermission(PermissionCodes.OUTPASS_REQUEST_CREATE, PermissionCodes.OUTPASS_REQUEST_VIEW,
                PermissionCodes.OUTPASS_APPROVE,
                PermissionCodes.OUTPASS_VERIFY, PermissionCodes.OUTPASS_GATE, PermissionCodes.OUTPASS_REPORT_VIEW);
        Map<String, Object> row = find(DETAIL + " where r.id=?", id);
        requireDepartment(((Number) row.get("departmentId")).longValue(),
                ((Number) row.get("employeeId")).longValue());
        row.put("events", jdbc.queryForList("""
                select ev.event_type as "eventType", u.full_name as "actorName",
                  ev.event_at as "eventAt", ev.remarks, cp.name as "checkpointName"
                from outpass_events ev join users u on u.id=ev.actor_id
                left join outpass_checkpoints cp on cp.id=ev.checkpoint_id
                where ev.request_id=? order by ev.id
                """, id));
        return row;
    }

    public Map<String, Object> lookup(String passNumber) {
        authorization.requireAnyPermission(PermissionCodes.OUTPASS_REQUEST_VIEW, PermissionCodes.OUTPASS_APPROVE,
                PermissionCodes.OUTPASS_VERIFY, PermissionCodes.OUTPASS_GATE);
        return request(findRequestId(passNumber));
    }

    private Long findRequestId(String passNumber) {
        if (passNumber == null || passNumber.isBlank()) {
            throw new BusinessException("Pass number is required");
        }

        Long id = jdbc.query("""
                select id
                from outpass_requests
                where pass_number = ?
                """,
                rs -> rs.next() ? rs.getLong(1) : null,
                passNumber.trim().toUpperCase(Locale.ROOT));

        if (id == null) {
            throw new ResourceNotFoundException(
                    "Outpass not found");
        }
        return id;
    }

    // =========================================================
    // ISSUE OUTPASS
    // =========================================================

    @Transactional
    public Map<String, Object> issue(IssueRequest body) {

        // Validate permission to create an outpass.
        authorization.requirePermission(
                PermissionCodes.OUTPASS_REQUEST_CREATE);

        Long actor = access.getCurrentUserId();

        // =====================================================
        // FETCH EMPLOYEE AND VALIDATE DEPARTMENT ACCESS
        // =====================================================

        Map<String, Object> employee = find("""
                SELECT
                    id,
                    department_id AS "departmentId"
                FROM employees
                WHERE id = ?
                  AND active = TRUE
                """,
                body.employeeId());

        long departmentId = ((Number) employee.get("departmentId")).longValue();

        requireDepartment(
                departmentId,
                body.employeeId());

        // =====================================================
        // FETCH ACTIVE OUTPASS TYPE CONFIGURATION
        // =====================================================

        Map<String, Object> type = find("""
                SELECT
                    id,
                    name,
                    movement_type AS "movementType",
                    color_code AS "colorCode",
                    number_prefix AS "numberPrefix",
                    default_duration_minutes AS "defaultMinutes",
                    max_duration_minutes AS "maxMinutes",
                    approval_required AS "approvalRequired",
                    verification_required AS "verificationRequired",
                    return_required AS "returnRequired",
                    reason_required AS "reasonRequired"
                FROM outpass_types
                WHERE id = ?
                  AND active = TRUE
                """,
                body.passTypeId());

        // =====================================================
        // VALIDATE ALLOWED DURATION
        // =====================================================

        Integer allowed = body.allowedMinutes() == null
                ? (Integer) type.get("defaultMinutes")
                : body.allowedMinutes();

        Integer max = (Integer) type.get("maxMinutes");

        if (allowed != null
                && (allowed <= 0 || (max != null && allowed > max))) {

            throw new BusinessException(
                    "Allowed duration is outside the pass type limit");
        }

        // =====================================================
        // VALIDATE OUTPASS REASON
        // =====================================================

        String reason = body.reason() == null
                ? null
                : body.reason().trim();

        if (Boolean.TRUE.equals(type.get("reasonRequired"))
                && (reason == null || reason.isBlank())) {

            throw new BusinessException(
                    "Reason is required for this pass type");
        }

        if (reason != null && reason.length() > 500) {

            throw new BusinessException(
                    "Reason is too long");
        }

        // =====================================================
        // DETERMINE INITIAL OUTPASS STATUS
        // =====================================================

        boolean approval = Boolean.TRUE.equals(type.get("approvalRequired"));

        String initialStatus = approval
                ? "PENDING_APPROVAL"
                : "APPROVED";

        // =====================================================
        // GENERATE PREFIX-BASED OUTPASS NUMBER
        // =====================================================

        OutpassNumberPrefix numberPrefix = OutpassNumberPrefix.valueOf(
                (String) type.get("numberPrefix"));

        String passNumber = outpassNumberGenerator.generate(numberPrefix);

        // =====================================================
        // SAVE OUTPASS REQUEST
        // =====================================================

        Long id = jdbc.queryForObject("""
                INSERT INTO outpass_requests (
                    pass_number,
                    employee_id,
                    department_id,
                    pass_type_id,
                    pass_type_name,
                    movement_type,
                    color_code,
                    allowed_minutes,
                    approval_required,
                    verification_required,
                    return_required,
                    reason,
                    status,
                    issued_by,
                    approved_by,
                    approved_at
                )
                VALUES (
                    ?, ?, ?, ?, ?, ?, ?, ?,
                    ?, ?, ?, ?, ?, ?, ?, ?
                )
                RETURNING id
                """,
                Long.class,
                passNumber,
                body.employeeId(),
                departmentId,
                body.passTypeId(),
                type.get("name"),
                type.get("movementType"),
                type.get("colorCode"),
                allowed,
                approval,
                type.get("verificationRequired"),
                type.get("returnRequired"),
                reason,
                initialStatus,
                actor,
                null,
                null);

        // =====================================================
        // RECORD OUTPASS ISSUANCE EVENT
        // =====================================================

        event(id, "ISSUED", actor, null);

        // Return the newly created outpass details.
        return request(id);
    }

    /**
     * Single transactional entry point for camera scans. The transition method
     * locks the request row before checking its status and saving movement.
     */
    @Transactional
    public Map<String, Object> scanGate(GateScanRequest body) {
        authorization.requirePermission(PermissionCodes.OUTPASS_GATE);
        Long id = findRequestId(body.passNumber());

        return transition(
                id,
                body.action().name(),
                null,
                body.checkpointId(),
                Boolean.TRUE.equals(body.stampVerified()));
    }

    /**
     * Backward-compatible overload for existing controller actions.
     * Manual OUT requests that require a stamp must use the five-argument
     * overload and supply an explicit stamp confirmation.
     */
    @Transactional
    public Map<String, Object> transition(
            Long id,
            String action,
            String remarks,
            Long checkpointId) {

        return transition(id, action, remarks, checkpointId, false);
    }

    @Transactional
    public Map<String, Object> transition(
            Long id,
            String action,
            String remarks,
            Long checkpointId,
            boolean stampVerified) {

        Long actor = access.getCurrentUserId();

        Map<String, Object> row = find("""
                select id,
                       employee_id as "employeeId",
                       department_id as "departmentId",
                       status,
                       movement_type as "movementType",
                       verification_required as "verificationRequired",
                       return_required as "returnRequired",
                       allowed_minutes as "allowedMinutes",
                       issued_by as "issuedBy"
                from outpass_requests
                where id = ?
                for update
                """, id);

        long departmentId = ((Number) row.get("departmentId")).longValue();
        long employeeId = ((Number) row.get("employeeId")).longValue();

        requireDepartment(departmentId, employeeId);

        String status = (String) row.get("status");
        String movementType = (String) row.get("movementType");

        String checkpointType = null;
        if (Set.of("VERIFY", "VERIFY_REJECT", "OUT", "IN").contains(action)) {
            checkpointType = requireCheckpoint(checkpointId, action, movementType);
        }

        String eventRemarks = normalizeRemarks(remarks);
        String next;
        String sql;

        switch (action) {
            case "APPROVE" -> {
                authorization.requirePermission(PermissionCodes.OUTPASS_APPROVE);
                require(status, "PENDING_APPROVAL");

                next = "APPROVED";
                sql = """
                        update outpass_requests
                        set status=?, approved_by=?, approved_at=current_timestamp,
                            version=version+1
                        where id=?
                        """;
            }

            case "REJECT" -> {
                authorization.requirePermission(PermissionCodes.OUTPASS_APPROVE);
                require(status, "PENDING_APPROVAL");
                requireRejectionReason(eventRemarks);

                next = "REJECTED";
                sql = """
                        update outpass_requests
                        set status=?, approved_by=?, approved_at=current_timestamp,
                            version=version+1
                        where id=?
                        """;
            }

            case "VERIFY" -> {
                authorization.requirePermission(PermissionCodes.OUTPASS_VERIFY);
                require(status, "APPROVED");

                if (!Boolean.TRUE.equals(row.get("verificationRequired"))) {
                    throw new ConflictException("Checking is not required for this pass");
                }

                next = "VERIFIED";
                sql = """
                        update outpass_requests
                        set status=?, checked_by=?, checked_at=current_timestamp,
                            version=version+1
                        where id=?
                        """;
            }

            case "VERIFY_REJECT" -> {
                authorization.requirePermission(PermissionCodes.OUTPASS_VERIFY);
                require(status, "APPROVED");
                requireRejectionReason(eventRemarks);

                next = "REJECTED";
                sql = """
                        update outpass_requests
                        set status=?, checked_by=?, checked_at=current_timestamp,
                            version=version+1
                        where id=?
                        """;
            }

            case "OUT" -> {
                authorization.requirePermission(PermissionCodes.OUTPASS_GATE);
                if (!Set.of("APPROVED", "VERIFIED").contains(status)) {
                    throw new ConflictException("Outpass is not ready for exit");
                }

                boolean verificationRequired = Boolean.TRUE.equals(row.get("verificationRequired"));

                if (verificationRequired && !"VERIFIED".equals(status)) {
                    throw new ConflictException("Outpass requires checking centre verification before exit");
                }

                if (verificationRequired && !stampVerified) {
                    throw new BusinessException(
                            "Physical checking centre stamp must be verified");
                }

                boolean returnRequired = Boolean.TRUE.equals(row.get("returnRequired"));

                if (returnRequired
                        && !Set.of("ENTRY_EXIT_GATE", "INTERNAL_GATE").contains(checkpointType)) {
                    throw new BusinessException(
                            "Returnable passes require a combined entry and exit gate");
                }

                if (stampVerified) {
                    String confirmation = "Physical checking stamp verified by gate operator";
                    eventRemarks = normalizeRemarks(eventRemarks == null
                            ? confirmation
                            : confirmation + "; " + eventRemarks);
                }

                next = returnRequired ? "EXITED" : "COMPLETED";
                sql = """
                        update outpass_requests
                        set status=?, out_by=?, out_at=current_timestamp,
                            expected_return_at=case
                                when ?::integer is null or not return_required then null
                                else current_timestamp + (? * interval '1 minute')
                            end,
                            version=version+1
                        where id=?
                        """;
            }

            case "IN" -> {
                authorization.requirePermission(PermissionCodes.OUTPASS_GATE);
                require(status, "EXITED");
                requireSameReturnGate(id, checkpointId);

                next = "COMPLETED";
                sql = """
                        update outpass_requests
                        set status=?, in_by=?, in_at=current_timestamp,
                            version=version+1
                        where id=?
                        """;
            }

            case "CANCEL" -> {
                authorization.requirePermission(PermissionCodes.OUTPASS_REQUEST_CANCEL);
                if (!Set.of("PENDING_APPROVAL", "APPROVED", "VERIFIED").contains(status)) {
                    throw new ConflictException("This outpass cannot be cancelled");
                }

                if (!isGlobal()
                        && ((Number) row.get("issuedBy")).longValue() != actor.longValue()) {
                    throw new AccessDeniedException("Only the issuer can cancel this outpass");
                }

                next = "CANCELLED";
                sql = """
                        update outpass_requests
                        set status=?, version=version+1
                        where id=?
                        """;
            }

            default -> throw new BusinessException("Unknown outpass action");
        }

        switch (action) {
            case "OUT" -> jdbc.update(
                    sql,
                    next,
                    actor,
                    row.get("allowedMinutes"),
                    row.get("allowedMinutes"),
                    id);
            case "CANCEL" -> jdbc.update(sql, next, id);
            default -> jdbc.update(sql, next, actor, id);
        }

        event(id, action, actor, eventRemarks, checkpointId);

        return request(id);
    }

    private String normalizeRemarks(String remarks) {
        if (remarks == null || remarks.isBlank()) {
            return null;
        }

        String normalized = remarks.trim();

        if (normalized.length() > 500) {
            throw new BusinessException("Remarks cannot exceed 500 characters");
        }

        return normalized;
    }

    private void requireRejectionReason(String remarks) {
        if (remarks == null || remarks.isBlank()) {
            throw new BusinessException("Rejection reason is required");
        }
    }

    public List<Map<String, Object>> checkpoints() {
        authorization.requireAnyPermission(PermissionCodes.OUTPASS_CHECKPOINT_VIEW,
                PermissionCodes.OUTPASS_CHECKPOINT_MANAGE, PermissionCodes.OUTPASS_VERIFY,
                PermissionCodes.OUTPASS_GATE);
        return jdbc.queryForList(
                "select id, code, name, checkpoint_type as \"checkpointType\", active, version from outpass_checkpoints order by name");
    }

    @Transactional
    public Map<String, Object> createCheckpoint(CheckpointRequest body) {
        authorization.requirePermission(PermissionCodes.OUTPASS_CHECKPOINT_MANAGE);
        validateCheckpoint(body);
        Long id;
        try {
            id = jdbc.queryForObject(
                    "insert into outpass_checkpoints(code,name,checkpoint_type) values (?,?,?) returning id",
                    Long.class, body.code(), body.name().trim(), body.checkpointType());
        } catch (DuplicateKeyException ex) {
            throw new ConflictException("Checkpoint code already exists");
        }
        return find(
                "select id, code, name, checkpoint_type as \"checkpointType\", active, version from outpass_checkpoints where id=?",
                id);
    }

    @Transactional
    public Map<String, Object> updateCheckpoint(Long id, CheckpointRequest body) {
        authorization.requirePermission(PermissionCodes.OUTPASS_CHECKPOINT_MANAGE);
        validateCheckpoint(body);
        if (body.version() == null) {
            throw new BusinessException("Checkpoint version is required");
        }
        int updated;
        try {
            updated = jdbc.update("""
                    update outpass_checkpoints set code=?, name=?, checkpoint_type=?, version=version+1
                    where id=? and version=?
                    """, body.code(), body.name().trim(), body.checkpointType(), id, body.version());
        } catch (DuplicateKeyException ex) {
            throw new ConflictException("Checkpoint code already exists");
        }
        if (updated == 0) {
            throw new ConflictException("Checkpoint changed. Refresh and try again.");
        }
        return find(
                "select id, code, name, checkpoint_type as \"checkpointType\", active, version from outpass_checkpoints where id=?",
                id);
    }

    private void validateCheckpoint(CheckpointRequest body) {
        if (body.code() == null || !body.code().matches("[A-Z0-9_]{1,40}") || body.name() == null
                || body.name().isBlank() || body.name().length() > 120)
            throw new BusinessException("Valid checkpoint code and name are required");
        if (body.checkpointType() == null
                || !Set.of("CHECKING_CENTRE", "INTERNAL_GATE", "EXIT_GATE", "ENTRY_GATE", "ENTRY_EXIT_GATE")
                        .contains(body.checkpointType()))
            throw new BusinessException("Invalid checkpoint type");
    }

    @Transactional
    public Map<String, Object> checkpointStatus(Long id, CheckpointRequest body) {
        authorization.requirePermission(PermissionCodes.OUTPASS_CHECKPOINT_MANAGE);
        if (body.active() == null || body.version() == null)
            throw new BusinessException("Active status and version are required");
        int updated = jdbc.update("update outpass_checkpoints set active=?, version=version+1 where id=? and version=?",
                body.active(), id, body.version());
        if (updated == 0)
            throw new ConflictException("Checkpoint changed. Refresh and try again.");
        return find(
                "select id, code, name, checkpoint_type as \"checkpointType\", active, version from outpass_checkpoints where id=?",
                id);
    }

    private String requireCheckpoint(
            Long id,
            String action,
            String movementType) {

        if (id == null) {
            throw new BusinessException("Checkpoint is required");
        }

        Map<String, Object> checkpoint = find("""
                select checkpoint_type as "checkpointType"
                from outpass_checkpoints
                where id = ? and active
                """, id);

        String type = (String) checkpoint.get("checkpointType");
        boolean internal = "INTERNAL".equals(movementType);

        boolean valid = switch (action) {
            case "VERIFY", "VERIFY_REJECT" ->
                "CHECKING_CENTRE".equals(type);
            case "OUT" -> internal
                    ? Set.of("INTERNAL_GATE", "ENTRY_EXIT_GATE").contains(type)
                    : Set.of("EXIT_GATE", "ENTRY_EXIT_GATE").contains(type);
            case "IN" -> internal
                    ? Set.of("INTERNAL_GATE", "ENTRY_EXIT_GATE").contains(type)
                    : Set.of("ENTRY_GATE", "ENTRY_EXIT_GATE").contains(type);
            default -> false;
        };

        if (!valid) {
            throw new BusinessException("Wrong checkpoint for this action");
        }

        return type;
    }

    private void requireSameReturnGate(Long requestId, Long checkpointId) {
        Long exitCheckpointId = jdbc.query("""
                select checkpoint_id
                from outpass_events
                where request_id = ?
                  and event_type = 'OUT'
                order by id desc
                limit 1
                """,
                rs -> rs.next() ? rs.getObject(1, Long.class) : null,
                requestId);

        if (exitCheckpointId == null) {
            throw new ConflictException("Original exit gate could not be identified");
        }

        if (!exitCheckpointId.equals(checkpointId)) {
            throw new BusinessException(
                    "Employee must return through the original exit gate");
        }
    }

    public Map<String, Object> dashboard() {
        authorization.requirePermission(PermissionCodes.OUTPASS_REPORT_VIEW);
        Long actor = access.getCurrentUserId();
        return jdbc.queryForMap(
                """
                        select count(*) filter (where issued_at::date=current_date) as "todayIssued",
                          count(*) filter (where status='PENDING_APPROVAL') as "pendingApproval",
                          count(*) filter (where status in ('APPROVED','VERIFIED')) as "ready",
                          count(*) filter (where status='EXITED') as "outside",
                          count(*) filter (where status='COMPLETED') as "completed",
                          count(*) filter (where status='EXITED' and expected_return_at<current_timestamp) as "overdue"
                        from outpass_requests r where
                          (? or exists (select 1 from user_departments ud where ud.user_id=? and ud.department_id=r.department_id)
                            OR EXISTS (SELECT 1 FROM effective_employee_supervision s WHERE s.supervisor_id = ? AND s.employee_id = r.employee_id AND s.department_id = r.department_id))
                        """,
                isGlobal() || authorization.hasPermission(PermissionCodes.OUTPASS_REPORT_SCOPE_ALL), actor, actor);
    }

    public byte[] qr(Long id) {
        authorization.requirePermission(PermissionCodes.OUTPASS_REQUEST_VIEW);
        Map<String, Object> pass = request(id);
        long departmentId = ((Number) pass.get("departmentId")).longValue();
        long employeeId = ((Number) pass.get("employeeId")).longValue();
        Long actor = access.getCurrentUserId();
        if (!isGlobal() && !assignments.hasDepartment(actor, departmentId)
                && !assignments.hasEmployeeSupervision(actor, employeeId, departmentId)) {
            throw new AccessDeniedException("No access to this outpass QR");
        }
        if (!Set.of("APPROVED", "VERIFIED", "EXITED").contains(pass.get("status"))) {
            throw new ConflictException("Movement QR is unavailable for this outpass status");
        }
        String passNumber = (String) pass.get("passNumber");
        try (var output = new ByteArrayOutputStream()) {
            BitMatrix matrix = new MultiFormatWriter().encode(passNumber, BarcodeFormat.QR_CODE, 280, 280);
            BufferedImage image = new BufferedImage(matrix.getWidth(), matrix.getHeight(), BufferedImage.TYPE_INT_RGB);
            for (int y = 0; y < matrix.getHeight(); y++)
                for (int x = 0; x < matrix.getWidth(); x++)
                    image.setRGB(x, y, matrix.get(x, y) ? 0xFF000000 : 0xFFFFFFFF);
            ImageIO.write(image, "png", output);
            return output.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Could not generate outpass QR", e);
        }
    }

    private void require(String current, String expected) {
        if (!expected.equals(current)) {
            throw new ConflictException("Outpass is " + current + "; expected " + expected);
        }
    }

    private void requireDepartment(long departmentId, long employeeId) {
        if (isGlobal() || hasOperationScope() ||
                (authorization.hasPermission(PermissionCodes.OUTPASS_REPORT_VIEW) &&
                        authorization.hasPermission(PermissionCodes.OUTPASS_REPORT_SCOPE_ALL))) {
            return;
        }
        Long actor = access.getCurrentUserId();
        if (!assignments.hasDepartment(actor, departmentId)
                && !assignments.hasEmployeeSupervision(actor, employeeId, departmentId)) {
            throw new AccessDeniedException("No access to this employee's department");
        }
    }

    private boolean isGlobal() {
        return authorization.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL);
    }

    private boolean hasOperationScope() {
        return authorization.hasPermission(PermissionCodes.OUTPASS_OPERATION_SCOPE_ALL)
                && authorization.hasAnyPermission(PermissionCodes.OUTPASS_APPROVE,
                        PermissionCodes.OUTPASS_VERIFY, PermissionCodes.OUTPASS_GATE);
    }

    private Map<String, Object> find(String sql, Object... args) {
        List<Map<String, Object>> rows = jdbc.queryForList(sql, args);
        if (rows.isEmpty()) {
            throw new ResourceNotFoundException("Outpass record not found");
        }
        return rows.getFirst();
    }

    private void event(Long id, String type, Long actor, String remarks) {
        event(id, type, actor, remarks, null);
    }

    private void event(Long id, String type, Long actor, String remarks, Long checkpointId) {
        jdbc.update(
                "insert into outpass_events(request_id,event_type,actor_id,remarks,checkpoint_id) values (?,?,?,?,?)",
                id, type, actor, remarks == null ? null : remarks.trim(), checkpointId);
    }
}
