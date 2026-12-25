package com.otms.employee.attendance.service;

import java.io.BufferedInputStream;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

import org.apache.poi.poifs.filesystem.FileMagic;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.parser.Parser;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.otms.assignment.service.AssignmentAccessService;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.employee.attendance.dto.EmployeeAttendanceResponse;
import com.otms.employee.attendance.dto.EmployeeAttendanceSummaryResponse;
import com.otms.employee.attendance.dto.UpdateEmployeeAttendanceRequest;
import com.otms.employee.attendance.entity.EmployeeAttendance;
import com.otms.employee.attendance.enums.EmployeeAttendanceStatus;
import com.otms.employee.attendance.repository.EmployeeAttendanceRepository;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;

import lombok.RequiredArgsConstructor;

import com.otms.overtime.calculation.service.OvertimeCalculationJobService;
import com.otms.overtime.calculation.service.OvertimeCalculationJobService.CalculationJobRequest;
import com.otms.overtime.calculation.enums.OvertimeCalculationTriggerSource;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EmployeeAttendanceService {

    private final EmployeeAttendanceRepository employeeAttendanceRepository;

    private final AssignmentAccessService accessService;

    private final OvertimeCalculationJobService overtimeCalculationJobService;

    private static final long MAX_FILE_BYTES = 10L * 1024 * 1024;
    private static final int MAX_ROWS = 25_000;
    private static final int PREVIEW_PAGE_SIZE = 100;
    private static final int MAX_COLUMN_SPAN = 256;
    private static final int REPORT_ROW_ALLOWANCE = 1_000;
    private static final DateTimeFormatter PUNCH_TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm:ss");

    private static final List<DateTimeFormatter> ATTENDANCE_DATE_FORMATS = List.of(
            DateTimeFormatter.ISO_LOCAL_DATE,

            DateTimeFormatter.ofPattern("dd-MM-uuuu")
                    .withResolverStyle(ResolverStyle.STRICT),

            DateTimeFormatter.ofPattern("dd/MM/uuuu")
                    .withResolverStyle(ResolverStyle.STRICT),

            DateTimeFormatter.ofPattern("uuuu/MM/dd")
                    .withResolverStyle(ResolverStyle.STRICT),

            DateTimeFormatter.ofPattern("d-M-uuuu")
                    .withResolverStyle(ResolverStyle.STRICT),

            DateTimeFormatter.ofPattern("d/M/uuuu")
                    .withResolverStyle(ResolverStyle.STRICT));

    private static final String STATUS_SQL = """
            CASE WHEN a.check_in_time IS NULL AND a.check_out_time IS NULL THEN 'NO_PUNCH'
                 WHEN a.check_in_time IS NULL OR a.check_out_time IS NULL THEN 'MISSING_PUNCH'
                 WHEN a.check_out_time <= a.check_in_time THEN 'REVIEW_REQUIRED'
                 ELSE 'COMPLETE' END
            """;

    private static final String SELECT_SQL = """
            SELECT a.id, a.employee_id, e.full_name AS employee_name,
                   e.department_id, d.name AS department_name,
                   a.attendance_date, a.check_in_time, a.check_out_time,
                   a.imported_by, a.imported_at,
            """ + STATUS_SQL + " AS status " + """
            FROM employee_attendance a
            JOIN employees e ON e.id = a.employee_id
            LEFT JOIN departments d ON d.id = e.department_id
            """;

    private final JdbcTemplate jdbc;
    private final AuthorizationService authorization;
    private final AssignmentAccessService assignments;

    public record Preview(
            int totalRows,
            int readyRows,
            int reviewRows,
            int page,
            int pageSize,
            List<PreviewRow> rows) {
    }

    public record PreviewRow(
            int reportRow,
            String name,
            Long employeeId,
            LocalDate date,
            LocalTime checkInTime,
            LocalTime checkOutTime,
            String issue) {
    }

    private record EmployeeMatch(Long id, String name) {
    }

    private record ReportRow(int rowNumber, List<String> cells) {
    }

    private record ReportTable(List<ReportRow> rows, int nameColumn,
            int dateColumn, int checkInColumn, int checkOutColumn) {
    }

    public Preview previewImport(MultipartFile file, int page) {
        authorization.requirePermission("ATTENDANCE_VERIFICATION_UPDATE");

        if (page < 0) {
            throw new BusinessException("Preview page must be zero or greater.");
        }

        List<PreviewRow> rows = readPreviewRows(file);
        int readyRows = (int) rows.stream()
                .filter(row -> row.issue() == null)
                .count();

        int start = (int) Math.min((long) page * PREVIEW_PAGE_SIZE, rows.size());
        int end = Math.min(start + PREVIEW_PAGE_SIZE, rows.size());

        return new Preview(
                rows.size(),
                readyRows,
                rows.size() - readyRows,
                page,
                PREVIEW_PAGE_SIZE,
                List.copyOf(rows.subList(start, end)));
    }

    /** Reads and validates report rows without saving attendance. */
    private List<PreviewRow> readPreviewRows(MultipartFile file) {
        if (file == null || file.isEmpty() || file.getSize() > MAX_FILE_BYTES) {
            throw new BusinessException("Choose an attendance report of 10 MB or less.");
        }
        ReportTable report = readReport(file);
        Map<String, List<EmployeeMatch>> employeesByName = loadEmployeesByName();
        List<PreviewRow> rows = new ArrayList<>();
        for (ReportRow row : report.rows()) {
            rows.add(parseRow(report, row.cells(), row.rowNumber(), employeesByName));
        }
        if (rows.isEmpty()) {
            throw new BusinessException("Attendance headers were found, but no attendance records were extracted.");
        }
        return rows;
    }

    /**
     * Detects the actual file format, including HTML exported with an XLS
     * extension.
     */
    private ReportTable readReport(MultipartFile file) {
        try (InputStream input = new BufferedInputStream(file.getInputStream())) {
            FileMagic magic = FileMagic.valueOf(input);
            return switch (magic) {
                case OOXML, OLE2 -> readExcelReport(input);
                case HTML, XML, UNKNOWN -> readHtmlReport(input);
                default -> throw new BusinessException("Unsupported attendance report format.");
            };
        } catch (BusinessException e) {
            throw e;
        } catch (IOException | RuntimeException e) {
            throw new BusinessException("Unable to read the attendance report. Upload a valid Excel or HTML file.");
        }
    }

    /** Reads Excel worksheets and returns the first matching attendance table. */
    private ReportTable readExcelReport(InputStream input) throws IOException {
        try (Workbook workbook = WorkbookFactory.create(input)) {
            DataFormatter formatter = new DataFormatter(Locale.ROOT);
            for (Sheet sheet : workbook) {
                List<ReportRow> rows = new ArrayList<>();
                for (Row row : sheet) {
                    List<String> cells = new ArrayList<>();
                    for (int i = 0; i < row.getLastCellNum(); i++) {
                        cells.add(readExcelCell(row.getCell(i), formatter));
                    }
                    appendReportRow(rows, row.getRowNum() + 1, cells);
                }
                ReportTable report = identifyAttendanceTable(rows);
                if (report != null && !report.rows().isEmpty()) {
                    return report;
                }
            }
        }
        throw new BusinessException("No valid attendance table was found in the Excel workbook.");
    }

    /** Normalizes native Excel dates, times and cached formula results. */
    private String readExcelCell(Cell cell, DataFormatter formatter) {
        if (cell == null) {
            return "";
        }
        CellType type = cell.getCellType() == CellType.FORMULA
                ? cell.getCachedFormulaResultType()
                : cell.getCellType();
        if (type == CellType.NUMERIC && DateUtil.isCellDateFormatted(cell)) {
            double value = cell.getNumericCellValue();
            var dateTime = cell.getLocalDateTimeCellValue();
            return value >= 0 && value < 1
                    ? dateTime.toLocalTime().format(PUNCH_TIME_FORMATTER)
                    : dateTime.toLocalDate().toString();
        }
        if (cell.getCellType() == CellType.FORMULA) {
            return switch (type) {
                case STRING -> cell.getStringCellValue().strip();
                case NUMERIC -> formatter.formatRawCellContents(cell.getNumericCellValue(),
                        cell.getCellStyle().getDataFormat(), cell.getCellStyle().getDataFormatString());
                case BOOLEAN -> String.valueOf(cell.getBooleanCellValue());
                case BLANK -> "";
                default -> "#INVALID";
            };
        }
        return formatter.formatCellValue(cell).strip();
    }

    /**
     * Reads standard HTML and legacy HTML-based Excel reports.
     *
     * Parsing priority:
     * 1. Standard HTML tables.
     * 2. Legacy Excel document structures.
     * 3. Legacy document-level rows.
     *
     * Existing supported formats retain their original parsing priority.
     */
    private ReportTable readHtmlReport(InputStream input)
            throws IOException {
        byte[] content = input.readAllBytes();

        // 1. Standard HTML parsing.
        Document document = Jsoup.parse(
                new ByteArrayInputStream(content),
                null,
                "");

        ReportTable report = findHtmlAttendanceTable(document);

        if (report != null) {
            return report;
        }

        // 2. Legacy Excel HTML/XML parsing.
        Document legacyDocument = Jsoup.parse(
                new ByteArrayInputStream(content),
                null,
                "",
                Parser.xmlParser());

        report = findHtmlAttendanceTable(legacyDocument);

        if (report != null) {
            return report;
        }

        // 3. Attempt to recover rows from malformed legacy tables.
        report = readLegacyAttendanceRows(legacyDocument);

        if (report != null) {
            return report;
        }

        // 4. Detect external worksheet references.
        if (isExcelWorkbookFrameset(document)
                || isExcelWorkbookFrameset(legacyDocument)) {
            throw new BusinessException(
                    "The uploaded Excel report does not contain "
                            + "a readable embedded attendance table. "
                            + "Upload the associated worksheet.");
        }

        throw new BusinessException(
                "No valid attendance table was found. "
                        + "Expected Name, Date, Check In Time "
                        + "and Check Out Time columns.");
    }

    /**
     * Identifies an attendance table using the existing
     * row extraction and header validation logic.
     */
    private ReportTable findHtmlAttendanceTable(Document document) {
        for (Element table : document.select("table")) {
            List<ReportRow> rows = extractHtmlRows(table);

            ReportTable report = identifyAttendanceTable(rows);

            if (report != null && !report.rows().isEmpty()) {
                return report;
            }
        }

        return null;
    }

    /**
     * Extracts orphan attendance rows from malformed
     * legacy Excel HTML documents.
     */
    private ReportTable readLegacyAttendanceRows(Document document) {
        List<ReportRow> rows = new ArrayList<>();

        int rowNumber = 0;

        for (Element row : document.select("tr")) {
            rowNumber++;
            // Do not combine rows belonging to separate tables.
            if (row.closest("table") != null) {
                continue;
            }

            List<String> cells = extractHtmlCells(row);

            if (cells.isEmpty()) {
                continue;
            }

            appendReportRow(rows, rowNumber, cells);
        }

        ReportTable report = identifyAttendanceTable(rows);

        return report != null && !report.rows().isEmpty()
                ? report
                : null;
    }

    /**
     * Identifies Excel framesets referencing external worksheets.
     */
    private boolean isExcelWorkbookFrameset(Document document) {
        return document.selectFirst(
                "meta[name=Excel Workbook Frameset]") != null
                || document.selectFirst("frameset") != null
                || document.selectFirst("frame[src]") != null;
    }

    /**
     * Extracts rows belonging to the supplied HTML table.
     * Excludes rows from nested tables.
     */
    private List<ReportRow> extractHtmlRows(Element table) {
        List<ReportRow> rows = new ArrayList<>();

        int rowNumber = 0;

        for (Element row : table.select("tr")) {
            // Ignore rows belonging to nested tables.
            if (row.closest("table") != table) {
                continue;
            }

            rowNumber++;
            List<String> cells = extractHtmlCells(row);

            appendReportRow(rows, rowNumber, cells);
        }

        return rows;
    }

    /**
     * Extracts HTML table cell values while preserving
     * column positions and handling merged columns.
     */
    private List<String> extractHtmlCells(Element row) {
        List<String> cells = new ArrayList<>();

        for (Element cell : row.children()) {
            if (!"td".equals(cell.normalName())
                    && !"th".equals(cell.normalName())) {
                continue;
            }

            cells.add(cell.text().strip());

            int columnSpan = resolveColumnSpan(cell);

            // Preserve column positions for merged cells.
            for (int index = 1; index < columnSpan; index++) {
                cells.add("");
            }
        }

        return cells;
    }

    /**
     * Resolves the HTML colspan attribute safely.
     */
    private int resolveColumnSpan(Element cell) {
        if (!cell.hasAttr("colspan")) {
            return 1;
        }

        try {
            return Math.max(
                    1,
                    Math.min(
                            MAX_COLUMN_SPAN,
                            Integer.parseInt(cell.attr("colspan"))));
        } catch (NumberFormatException e) {
            return 1;
        }
    }

    /** Skips empty rows and bounds intermediate parsing memory. */
    private void appendReportRow(List<ReportRow> rows, int number, List<String> cells) {
        if (cells.stream().allMatch(String::isBlank)) {
            return;
        }
        if (rows.size() >= MAX_ROWS + REPORT_ROW_ALLOWANCE) {
            throw new BusinessException("Attendance report contains too many rows.");
        }
        rows.add(new ReportRow(number, cells));
    }

    /**
     * Finds required headers dynamically, ignoring report titles and repeated
     * headers.
     */
    private ReportTable identifyAttendanceTable(List<ReportRow> rows) {
        for (int index = 0; index < rows.size(); index++) {
            List<String> headers = rows.get(index).cells().stream()
                    .map(EmployeeAttendanceService::normalize).toList();
            int name = headers.indexOf("NAME");
            int date = headers.indexOf("DATE");
            int checkIn = headers.indexOf("CHECK IN TIME");
            int checkOut = headers.indexOf("CHECK OUT TIME");
            if (name < 0 || date < 0 || checkIn < 0 || checkOut < 0) {
                continue;
            }
            List<ReportRow> data = new ArrayList<>();
            for (int i = index + 1; i < rows.size(); i++) {
                ReportRow row = rows.get(i);
                if ("NAME".equals(normalize(cellText(row.cells(), name)))
                        && "DATE".equals(normalize(cellText(row.cells(), date)))) {
                    continue;
                }
                if (data.size() >= MAX_ROWS) {
                    throw new BusinessException("Attendance report exceeds 25,000 rows.");
                }
                data.add(row);
            }
            return new ReportTable(data, name, date, checkIn, checkOut);
        }
        return null;
    }

    // Resolve names only against employees available to this user.
    private Map<String, List<EmployeeMatch>> loadEmployeesByName() {
        boolean global = authorization.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL);
        Long userId = assignments.getCurrentUserId();

        List<EmployeeMatch> employees = jdbc.query("""
                SELECT e.id, e.full_name
                FROM employees e
                WHERE ? OR EXISTS (
                    SELECT 1
                    FROM user_departments ud
                    WHERE ud.user_id = ?
                      AND ud.department_id = e.department_id
                )
                """,
                (rs, row) -> new EmployeeMatch(rs.getLong("id"), rs.getString("full_name")),
                global, userId);

        Map<String, List<EmployeeMatch>> byName = new HashMap<>();
        for (EmployeeMatch employee : employees) {
            byName.computeIfAbsent(normalize(employee.name()), ignored -> new ArrayList<>())
                    .add(employee);
        }
        return byName;
    }

    /** Validates employee matching and each punch independently. */
    private PreviewRow parseRow(ReportTable report, List<String> cells, int reportRow,
            Map<String, List<EmployeeMatch>> employeesByName) {
        String name = cellText(cells, report.nameColumn());
        List<EmployeeMatch> matches = employeesByName.getOrDefault(normalize(name), List.of());
        Long employeeId = matches.size() == 1 ? matches.getFirst().id() : null;
        LocalDate date = null;
        LocalTime checkIn = null;
        LocalTime checkOut = null;
        List<String> issues = new ArrayList<>();
        if (name.isBlank()) {
            issues.add("Employee name is missing.");
        } else if (matches.isEmpty()) {
            issues.add("No matching employee is available in your scope.");
        } else if (matches.size() > 1) {
            issues.add("Multiple employees match this name.");
        }
        try {
            date = parseAttendanceDate(cellText(cells, report.dateColumn()));
        } catch (DateTimeParseException e) {
            issues.add("Invalid attendance date.");
        }
        try {
            checkIn = parsePunch(cellText(cells, report.checkInColumn()));
        } catch (DateTimeParseException e) {
            issues.add("Invalid check-in time.");
        }
        try {
            checkOut = parsePunch(cellText(cells, report.checkOutColumn()));
        } catch (DateTimeParseException e) {
            issues.add("Invalid check-out time.");
        }
        if (checkIn != null && checkOut != null && !checkOut.isAfter(checkIn)) {
            issues.add("Invalid punch sequence. Review for an overnight shift.");
        }
        return new PreviewRow(reportRow, name, employeeId, date, checkIn, checkOut,
                issues.isEmpty() ? null : String.join(" ", issues));
    }

    /**
     * Parses attendance dates from Excel and HTML reports.
     * Supports ISO dates and day-first date formats.
     */
    private static LocalDate parseAttendanceDate(String value) {
        String date = value == null
                ? ""
                : value.replace('\u00A0', ' ').strip();

        if (date.isBlank()) {
            throw new DateTimeParseException(
                    "Attendance date is missing.",
                    date,
                    0);
        }

        for (DateTimeFormatter formatter : ATTENDANCE_DATE_FORMATS) {
            try {
                return LocalDate.parse(date, formatter);
            } catch (DateTimeParseException ignored) {
                // Continue with the next supported date format.
            }
        }

        throw new DateTimeParseException(
                "Unsupported attendance date format: " + date,
                date,
                0);
    }

    private static LocalTime parsePunch(String value) {
        String punch = value.strip();
        return punch.isBlank() || "-".equals(punch) || "—".equals(punch)
                ? null
                : LocalTime.parse(punch);
    }

    private static String cellText(List<String> cells, int index) {
        return index >= 0 && index < cells.size() ? cells.get(index).strip() : "";
    }

    private static String normalize(String value) {
        return value.replace('\u00A0', ' ')
                .strip()
                .replaceAll("\\s+", " ")
                .toUpperCase(Locale.ROOT);
    }

    public record ImportResult(int saved, int alreadyRecorded, int skipped) {
    }

    private record AttendanceKey(Long employeeId, LocalDate date) {
    }

    // @Transactional
    // public ImportResult confirmImport(MultipartFile file) {
    // authorization.requirePermission("ATTENDANCE_VERIFICATION_UPDATE");

    // Long importerId = assignments.getCurrentUserId();
    // List<PreviewRow> rows = readPreviewRows(file);

    // // If a file contains conflicting punches for the same employee and day,
    // // skip that employee-day so file order cannot decide which punches are
    // saved.
    // Map<AttendanceKey, PreviewRow> candidates = new LinkedHashMap<>();
    // Set<AttendanceKey> conflicts = new HashSet<>();
    // int skipped = 0;

    // for (PreviewRow row : rows) {
    // if (row.issue() != null || row.employeeId() == null || row.date() == null) {
    // skipped++;
    // continue;
    // }

    // var key = new AttendanceKey(row.employeeId(), row.date());
    // PreviewRow previous = candidates.putIfAbsent(key, row);

    // if (previous != null) {
    // skipped++;
    // if (!Objects.equals(previous.checkInTime(), row.checkInTime())
    // || !Objects.equals(previous.checkOutTime(), row.checkOutTime())) {
    // conflicts.add(key);
    // }
    // }
    // }

    // int saved = 0;
    // int alreadyRecorded = 0;

    // for (var entry : candidates.entrySet()) {
    // if (conflicts.contains(entry.getKey())) {
    // skipped++;
    // continue;
    // }

    // PreviewRow row = entry.getValue();
    // int inserted = jdbc.update("""
    // INSERT INTO employee_attendance
    // (employee_id, attendance_date, check_in_time, check_out_time,
    // imported_by, imported_at)
    // VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    // ON CONFLICT (employee_id, attendance_date) DO NOTHING
    // """,
    // row.employeeId(),
    // row.date(),
    // row.checkInTime(),
    // row.checkOutTime(),
    // importerId);

    // saved += inserted;
    // alreadyRecorded += 1 - inserted;
    // }

    // return new ImportResult(saved, alreadyRecorded, skipped);
    // }

    private record AttendanceQuery(String sql, List<Object> args) {
    }

    public record AttendancePage(List<EmployeeAttendanceResponse> content,
            int page, int size, long totalElements, long totalPages) {
    }

    // Build parameterized filters; never concatenate user-supplied SQL.
    private AttendanceQuery attendanceQuery(LocalDate fromDate, LocalDate toDate,
            Long employeeId, Long departmentId, String search,
            EmployeeAttendanceStatus status, Long id) {
        if (fromDate != null && toDate != null && fromDate.isAfter(toDate)) {
            throw new BusinessException("From date must not be after to date.");
        }
        StringBuilder sql = new StringBuilder(SELECT_SQL).append("""
                WHERE (? OR EXISTS (SELECT 1 FROM user_departments ud
                    WHERE ud.user_id = ? AND ud.department_id = e.department_id))
                """);
        List<Object> args = new ArrayList<>();
        args.add(authorization.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL));
        args.add(assignments.getCurrentUserId());
        if (fromDate != null) {
            sql.append(" AND a.attendance_date >= ?");
            args.add(fromDate);
        }
        if (toDate != null) {
            sql.append(" AND a.attendance_date <= ?");
            args.add(toDate);
        }
        if (employeeId != null) {
            sql.append(" AND a.employee_id = ?");
            args.add(employeeId);
        }
        if (departmentId != null) {
            sql.append(" AND e.department_id = ?");
            args.add(departmentId);
        }
        if (id != null) {
            sql.append(" AND a.id = ?");
            args.add(id);
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND strpos(lower(e.full_name), lower(?)) > 0");
            args.add(search.strip());
        }
        if (status != null) {
            sql.append(" AND (").append(STATUS_SQL).append(") = ?");
            args.add(status.name());
        }
        return new AttendanceQuery(sql.toString(), args);
    }

    // Convert database rows into the public response without exposing entities.
    private EmployeeAttendanceResponse mapAttendance(ResultSet rs, int row)
            throws SQLException {
        LocalTime in = rs.getObject("check_in_time", LocalTime.class);
        LocalTime out = rs.getObject("check_out_time", LocalTime.class);
        String status = rs.getString("status");
        Long minutes = "COMPLETE".equals(status) ? Duration.between(in, out).toMinutes() : null;
        return new EmployeeAttendanceResponse(rs.getLong("id"), rs.getLong("employee_id"),
                rs.getString("employee_name"), rs.getObject("department_id", Long.class),
                rs.getString("department_name"), rs.getObject("attendance_date", LocalDate.class),
                in, out, minutes, status, rs.getLong("imported_by"),
                rs.getTimestamp("imported_at").toInstant());
    }

    // Paginated records with a deterministic sort order.
    public AttendancePage getAttendance(LocalDate fromDate, LocalDate toDate,
            Long employeeId, Long departmentId, String search, EmployeeAttendanceStatus status,
            int page, int size) {
        authorization.requirePermission(PermissionCodes.EMPLOYEE_ATTENDANCE_VIEW);
        if (page < 0 || size < 1 || size > 200) {
            throw new BusinessException("Page must be non-negative and size must be between 1 and 200.");
        }
        var query = attendanceQuery(fromDate, toDate, employeeId, departmentId, search, status, null);
        long total = jdbc.queryForObject("SELECT count(*) FROM (" + query.sql() + ") q",
                Long.class, query.args().toArray());
        List<Object> args = new ArrayList<>(query.args());
        args.add(size);
        args.add((long) page * size);
        var rows = jdbc.query(query.sql() + " ORDER BY a.attendance_date DESC, a.id DESC LIMIT ? OFFSET ?",
                this::mapAttendance, args.toArray());
        return new AttendancePage(rows, page, size, total, total / size + (total % size == 0 ? 0 : 1));
    }

    // Scope the detail lookup as well, preventing access by guessed IDs.
    public EmployeeAttendanceResponse getAttendanceById(Long id) {
        authorization.requirePermission(PermissionCodes.EMPLOYEE_ATTENDANCE_VIEW);
        var query = attendanceQuery(null, null, null, null, null, null, id);
        return jdbc.query(query.sql(), this::mapAttendance, query.args().toArray()).stream()
                .findFirst().orElseThrow(() -> new ResourceNotFoundException("Attendance record not found."));
    }

    // Aggregate only imported records, not presumed employee absences.
    public EmployeeAttendanceSummaryResponse getSummary(LocalDate fromDate, LocalDate toDate,
            Long employeeId, Long departmentId, String search) {
        authorization.requirePermission(PermissionCodes.EMPLOYEE_ATTENDANCE_VIEW);
        var query = attendanceQuery(fromDate, toDate, employeeId, departmentId, search, null, null);
        return jdbc.queryForObject("""
                SELECT count(*) AS total,
                    count(*) FILTER (WHERE status = 'COMPLETE') AS complete,
                    count(*) FILTER (WHERE status = 'MISSING_PUNCH') AS missing,
                    count(*) FILTER (WHERE status = 'NO_PUNCH') AS no_punch,
                    count(*) FILTER (WHERE status = 'REVIEW_REQUIRED') AS review
                FROM (
                """ + query.sql() + ") q", (rs, row) -> new EmployeeAttendanceSummaryResponse(
                rs.getLong("total"), rs.getLong("complete"), rs.getLong("missing"),
                rs.getLong("no_punch"), rs.getLong("review")), query.args().toArray());
    }

    // Export the same filtered and scoped records, with a bounded row count.
    public byte[] exportAttendance(LocalDate fromDate, LocalDate toDate, Long employeeId,
            Long departmentId, String search, EmployeeAttendanceStatus status) {
        authorization.requirePermission(PermissionCodes.EMPLOYEE_ATTENDANCE_EXPORT);
        var query = attendanceQuery(fromDate, toDate, employeeId, departmentId, search, status, null);
        var rows = jdbc.query(query.sql() + " ORDER BY a.attendance_date DESC, a.id DESC LIMIT 25001",
                this::mapAttendance, query.args().toArray());
        if (rows.size() > MAX_ROWS) {
            throw new BusinessException("Export exceeds 25,000 rows. Narrow the filters.");
        }
        try (var workbook = new XSSFWorkbook();
                var output = new ByteArrayOutputStream()) {
            var sheet = workbook.createSheet("Attendance");
            String[] headers = { "Employee ID", "Employee", "Department", "Date", "Check In", "Check Out",
                    "Punch Duration (minutes)", "Status" };
            var header = sheet.createRow(0);
            for (int i = 0; i < headers.length; i++) {
                header.createCell(i).setCellValue(headers[i]);
                sheet.setColumnWidth(i, 24 * 256);
            }
            int index = 1;
            for (var item : rows) {
                var row = sheet.createRow(index++);
                row.createCell(0).setCellValue(item.employeeId().toString());
                row.createCell(1).setCellValue(item.employeeName());
                row.createCell(2).setCellValue(Objects.toString(item.departmentName(), ""));
                row.createCell(3).setCellValue(item.attendanceDate().toString());
                row.createCell(4).setCellValue(Objects.toString(item.checkInTime(), ""));
                row.createCell(5).setCellValue(Objects.toString(item.checkOutTime(), ""));
                if (item.workingMinutes() != null) {
                    row.createCell(6).setCellValue(item.workingMinutes().doubleValue());
                }
                row.createCell(7).setCellValue(item.status());
            }
            sheet.createFreezePane(0, 1);
            workbook.write(output);
            return output.toByteArray();
        } catch (IOException e) {
            throw new BusinessException("Could not export attendance records.");
        }
    }
    // /**
    // * Update check-in and check-out times of an existing
    // * employee attendance record.
    // */
    // @Transactional
    // public EmployeeAttendanceResponse updateAttendance(
    // Long id,
    // UpdateEmployeeAttendanceRequest request) {

    // // Validate update permission
    // authorization.requirePermission(PermissionCodes.EMPLOYEE_ATTENDANCE_UPDATE);

    // // Validate employee attendance access
    // validateAttendanceAccess(id);

    // // Retrieve and lock attendance record
    // EmployeeAttendance attendance = employeeAttendanceRepository
    // .findByIdForUpdate(id)
    // .orElseThrow(() -> new ResourceNotFoundException(
    // "Attendance record not found."));
    // // Validate attendance timings
    // validateAttendanceTimings(request.getCheckInTime(),
    // request.getCheckOutTime());
    // // Update attendance punches
    // attendance.setCheckInTime(request.getCheckInTime());
    // attendance.setCheckOutTime(request.getCheckOutTime());
    // // Update modification metadata
    // attendance.setUpdatedBy(accessService.getCurrentUserId());
    // attendance.setUpdatedAt(Instant.now());
    // // Persist changes before retrieving the updated response
    // employeeAttendanceRepository.saveAndFlush(attendance);
    // return getAttendanceById(id);
    // }
    /**
     * Updates employee attendance punches and queues
     * the employee's overtime for recalculation.
     *
     * Attendance modification and calculation job creation
     * execute within the same transaction.
     */
    @Transactional
    public EmployeeAttendanceResponse updateAttendance(
            Long id,
            UpdateEmployeeAttendanceRequest request) {

        // Validate update permission.
        authorization.requirePermission(
                PermissionCodes.EMPLOYEE_ATTENDANCE_UPDATE);

        // Validate attendance access.
        validateAttendanceAccess(id);

        // Retrieve and lock attendance record.
        EmployeeAttendance attendance = employeeAttendanceRepository
                .findByIdForUpdate(id)
                .orElseThrow(
                        () -> new ResourceNotFoundException(
                                "Attendance record not found."));

        // Validate attendance timings.
        validateAttendanceTimings(
                request.getCheckInTime(),
                request.getCheckOutTime());

        // Avoid unnecessary updates and recalculation
        // when attendance punches have not changed.
        boolean punchesChanged = !Objects.equals(
                attendance.getCheckInTime(),
                request.getCheckInTime())

                || !Objects.equals(
                        attendance.getCheckOutTime(),
                        request.getCheckOutTime());

        if (!punchesChanged) {

            return getAttendanceById(id);
        }

        // Update attendance punches.
        attendance.setCheckInTime(
                request.getCheckInTime());

        attendance.setCheckOutTime(
                request.getCheckOutTime());

        // Update modification metadata.
        attendance.setUpdatedBy(
                accessService.getCurrentUserId());

        attendance.setUpdatedAt(
                Instant.now());

        // Persist attendance modifications.
        employeeAttendanceRepository.saveAndFlush(
                attendance);

        // Queue overtime recalculation.
        overtimeCalculationJobService.enqueueJob(

                attendance.getEmployeeId(),

                attendance.getAttendanceDate(),

                OvertimeCalculationTriggerSource.ATTENDANCE_UPDATE);

        // Return updated attendance details.
        return getAttendanceById(id);
    }

    /**
     * Validate whether the authenticated user has access
     * to the specified attendance record.
     */
    private void validateAttendanceAccess(Long attendanceId) {
        getAttendanceById(attendanceId);
    }

    /**
     * Validates attendance punches for same-day shifts.
     *
     * Missing punches are allowed and will require
     * attendance verification.
     */
    private void validateAttendanceTimings(
            LocalTime checkInTime,
            LocalTime checkOutTime) {

        // Allow missing attendance punches
        if (checkInTime == null || checkOutTime == null) {
            return;
        }

        // Checkout must be strictly later than check-in.
        if (!checkOutTime.isAfter(checkInTime)) {
            throw new BusinessException(
                    "Check-out time must be after check-in time.");
        }
    }

    /**
     * Validates and imports employee attendance records.
     *
     * Successfully inserted attendance records are queued
     * for background overtime calculation.
     *
     * Attendance persistence and job creation execute
     * within the same database transaction.
     */
    @Transactional
    public ImportResult confirmImport(MultipartFile file) {

        authorization.requirePermission(
                "ATTENDANCE_VERIFICATION_UPDATE");

        Long importerId = assignments.getCurrentUserId();

        List<PreviewRow> rows = readPreviewRows(file);

        // Resolve valid attendance records and conflicts.
        AttendanceImportCandidates importCandidates = resolveImportCandidates(rows);

        int saved = 0;

        int alreadyRecorded = 0;

        int skipped = importCandidates.skipped();

        // Collect successfully inserted attendance records
        // for background overtime calculation.
        List<CalculationJobRequest> calculationJobs = new ArrayList<>();

        // Persist validated attendance records.
        for (var entry : importCandidates.candidates().entrySet()) {

            AttendanceKey key = entry.getKey();

            // Skip employee-day combinations containing
            // conflicting attendance punches.
            if (importCandidates.conflicts().contains(key)) {

                skipped++;

                continue;
            }

            PreviewRow row = entry.getValue();

            int inserted = insertAttendanceRecord(
                    row,
                    importerId);

            if (inserted == 1) {

                saved++;

                calculationJobs.add(
                        new CalculationJobRequest(
                                row.employeeId(),
                                row.date()));

            } else {

                alreadyRecorded++;
            }
        }

        // Queue overtime calculations before committing
        // the attendance import transaction.
        enqueueAttendanceCalculationJobs(calculationJobs);

        return new ImportResult(
                saved,
                alreadyRecorded,
                skipped);
    }

    /**
     * Filters invalid attendance rows, removes duplicates
     * and identifies conflicting punches for the same
     * employee and attendance date.
     */
    private AttendanceImportCandidates resolveImportCandidates(
            List<PreviewRow> rows) {

        Map<AttendanceKey, PreviewRow> candidates = new LinkedHashMap<>();

        Set<AttendanceKey> conflicts = new HashSet<>();

        int skipped = 0;

        for (PreviewRow row : rows) {

            // Skip invalid or unmatched attendance rows.
            if (row.issue() != null
                    || row.employeeId() == null
                    || row.date() == null) {

                skipped++;

                continue;
            }

            AttendanceKey key = new AttendanceKey(
                    row.employeeId(),
                    row.date());

            PreviewRow previous = candidates.putIfAbsent(key, row);

            // Handle duplicate employee/date combinations.
            if (previous != null) {

                skipped++;

                if (hasConflictingPunches(previous, row)) {

                    conflicts.add(key);
                }
            }
        }

        return new AttendanceImportCandidates(
                candidates,
                conflicts,
                skipped);
    }

    /**
     * Determines whether two attendance rows for the
     * same employee and date contain different punches.
     */
    private boolean hasConflictingPunches(
            PreviewRow previous,
            PreviewRow current) {

        return !Objects.equals(
                previous.checkInTime(),
                current.checkInTime())

                || !Objects.equals(
                        previous.checkOutTime(),
                        current.checkOutTime());
    }

    /**
     * Inserts a validated attendance record.
     *
     * Existing attendance records are not overwritten.
     *
     * Returns:
     * 1 - Attendance inserted successfully.
     * 0 - Attendance already exists.
     */
    private int insertAttendanceRecord(
            PreviewRow row,
            Long importerId) {

        return jdbc.update("""
                INSERT INTO employee_attendance (
                    employee_id,
                    attendance_date,
                    check_in_time,
                    check_out_time,
                    imported_by,
                    imported_at
                )
                VALUES (
                    ?, ?, ?, ?, ?, CURRENT_TIMESTAMP
                )
                ON CONFLICT (
                    employee_id,
                    attendance_date
                )
                DO NOTHING
                """,

                row.employeeId(),

                row.date(),

                row.checkInTime(),

                row.checkOutTime(),

                importerId);
    }

    /**
     * Queues newly imported attendance records for
     * asynchronous overtime calculation.
     *
     * The background scheduler processes these jobs
     * after the attendance transaction commits.
     */
    private void enqueueAttendanceCalculationJobs(
            List<CalculationJobRequest> calculationJobs) {

        if (calculationJobs.isEmpty()) {

            return;
        }

        overtimeCalculationJobService.enqueueJobs(

                calculationJobs,

                OvertimeCalculationTriggerSource.ATTENDANCE_IMPORT);
    }

    /**
     * Holds validated attendance candidates, conflicting
     * employee/date combinations and skipped row count.
     */
    private record AttendanceImportCandidates(

            Map<AttendanceKey, PreviewRow> candidates,

            Set<AttendanceKey> conflicts,

            int skipped

    ) {
    }
}
