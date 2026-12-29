package com.otms.dailyproductivity.importer.parser;

import com.otms.common.exception.BusinessException;
import com.otms.dailyproductivity.importer.dto.ProductivityImportDtos.Entry;
import com.otms.dailyproductivity.importer.dto.ProductivityImportDtos.Issue;
import org.apache.poi.ss.usermodel.*;
import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.ResolverStyle;
import java.util.*;

@Component
public class ProductivityWorkbookParser {
    public static final int MAX_ROWS = 5000;
    public static final int MAX_COLS = 100;
    public static final int MAX_ENTRIES = 100000;
    private static final DateTimeFormatter DMY =
            DateTimeFormatter.ofPattern("dd-MM-uuuu").withResolverStyle(ResolverStyle.STRICT);

    public record Worker(long id, String code, String name, long departmentId,
                         String departmentCode, String departmentName) {}
    public record WorkType(long id, String name, BigDecimal target) {}
    public record Result(int rows, List<Entry> entries, int issueCount, List<Issue> issues) {}
    private record EntryKey(LocalDate date, long dept, long employee, long work) {}

    public static String key(String value) {
        return value == null ? "" : value.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }

    private static final Set<String> REQUIRED = Set.of("date", "cell", "punch no", "main kariger");

    public static boolean reservedHeader(String value) {
        return REQUIRED.contains(header(value));
    }

    private static String header(String value) {
        String k = key(value);
        return k.equals("punch no.") ? "punch no" : k;
    }

    public Result parse(byte[] bytes, List<Worker> workers, List<WorkType> types) {
        Map<String, Worker> workerMap = new HashMap<>();
        workers.forEach(w -> workerMap.put(key(w.code()), w));
        Map<String, WorkType> typeMap = new HashMap<>();
        for (WorkType type : types) {
            if (reservedHeader(type.name()) || typeMap.putIfAbsent(header(type.name()), type) != null)
                throw new BusinessException("Work type names conflict with Excel headers: " + type.name());
        }

        try (Workbook book = WorkbookFactory.create(new ByteArrayInputStream(bytes))) {
            if (book.getNumberOfSheets() != 1)
                throw new BusinessException("Use one worksheet per production batch.");
            Sheet sheet = book.getSheetAt(0);
            if (sheet.getLastRowNum() > MAX_ROWS)
                throw new BusinessException("Maximum " + MAX_ROWS + " production rows per upload.");
            Row headings = sheet.getRow(0);
            if (headings == null || headings.getLastCellNum() > MAX_COLS)
                throw new BusinessException("Missing header or too many columns.");
            DataFormatter fmt = new DataFormatter(Locale.ROOT);
            Map<String,Integer> columns = new HashMap<>();
            Map<Integer,WorkType> workColumns = new LinkedHashMap<>();
            int width = Math.max(0, headings.getLastCellNum());

            for (int c = 0; c < width; c++) {
                String h = header(text(headings.getCell(c), fmt));
                if (h.isEmpty()) throw new BusinessException("Blank Excel header at column " + (c+1));
                if (columns.putIfAbsent(h,c) != null)
                    throw new BusinessException("Duplicate Excel header: " + h);
                if (!REQUIRED.contains(h)) {
                    WorkType type = typeMap.get(h);
                    if (type == null) throw new BusinessException("Unknown or inactive work type: " + h);
                    workColumns.put(c,type);
                }
            }
            if (!columns.keySet().containsAll(REQUIRED) || workColumns.isEmpty())
                throw new BusinessException("Required headers: Date, Cell, Punch No., Main Kariger, and at least one active work type.");

            List<Entry> entries = new ArrayList<>();
            List<Issue> issues = new ArrayList<>();
            Set<EntryKey> seen = new HashSet<>();
            int rows = 0, issueCount = 0;
            for (int r = 1; r <= sheet.getLastRowNum(); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;
                try {
                    if (row.getLastCellNum() > MAX_COLS)
                        throw new IllegalArgumentException("Too many columns.");
                    boolean blank = true;
                    for (int c = 0; c < Math.max(0,row.getLastCellNum()); c++) {
                        if (!text(row.getCell(c),fmt).isBlank()) { blank = false; break; }
                    }
                    if (blank) continue;
                } catch (IllegalArgumentException ex) {
                    rows++; issueCount++;
                    if (issues.size() < 200) issues.add(new Issue(r+1,ex.getMessage()));
                    continue;
                }
                rows++;
                try {
                    for (int c = width; c < row.getLastCellNum(); c++)
                        if (!text(row.getCell(c),fmt).isBlank())
                            throw new IllegalArgumentException("Value in column without a header.");
                    LocalDate date = date(row.getCell(columns.get("date")),fmt);
                    if (date.isAfter(LocalDate.now(ZoneId.of("Asia/Kolkata"))))
                        throw new IllegalArgumentException("Production date is in the future.");
                    Worker w = workerMap.get(key(text(row.getCell(columns.get("punch no")),fmt)));
                    if (w == null) throw new IllegalArgumentException("Active Main Kariger punch number not found.");
                    String cell = key(text(row.getCell(columns.get("cell")),fmt));
                    if (cell.isEmpty() || !(cell.equals(key(w.departmentCode())) || cell.equals(key(w.departmentName()))))
                        throw new IllegalArgumentException("Cell does not match employee master.");
                    if (!key(text(row.getCell(columns.get("main kariger")),fmt)).equals(key(w.name())))
                        throw new IllegalArgumentException("Name does not match punch number.");

                    List<Entry> local = new ArrayList<>();
                    Set<EntryKey> localKeys = new HashSet<>();
                    for (var col : workColumns.entrySet()) {
                        BigDecimal quantity = quantity(row.getCell(col.getKey()),fmt);
                        if (quantity.signum() == 0) continue;
                        WorkType type = col.getValue();
                        EntryKey entryKey = new EntryKey(date,w.departmentId(),w.id(),type.id());
                        if (seen.contains(entryKey) || !localKeys.add(entryKey))
                            throw new IllegalArgumentException("Repeated employee/date/work type in this batch.");
                        local.add(new Entry(date,w.departmentId(),w.departmentName(),w.id(),
                                w.code(),w.name(),type.id(),type.name(),quantity,type.target()));
                    }
                    if (entries.size()+local.size() > MAX_ENTRIES)
                        throw new BusinessException("Too many production entries.");
                    seen.addAll(localKeys);
                    entries.addAll(local);
                } catch (IllegalArgumentException ex) {
                    issueCount++;
                    if (issues.size() < 200) issues.add(new Issue(r+1,ex.getMessage()));
                }
            }
            if (entries.isEmpty()) {
                issueCount++;
                if (issues.size() < 200) issues.add(new Issue(0,"No positive production quantities found."));
            }
            return new Result(rows,List.copyOf(entries),issueCount,List.copyOf(issues));
        } catch (BusinessException ex) {
            throw ex;
        } catch (IOException | RuntimeException ex) {
            throw new BusinessException("Cannot read workbook. Use the supplied .xlsx template.");
        }
    }

    private static String text(Cell cell, DataFormatter fmt) {
        if (cell == null) return "";
        if (cell.getCellType() == CellType.FORMULA || cell.getCellType() == CellType.ERROR)
            throw new IllegalArgumentException("Formula and error cells are not accepted; paste values.");
        return fmt.formatCellValue(cell).trim();
    }

    private static LocalDate date(Cell cell, DataFormatter fmt) {
        if (cell != null && cell.getCellType() == CellType.NUMERIC && DateUtil.isCellDateFormatted(cell))
            return cell.getLocalDateTimeCellValue().toLocalDate();
        String s = text(cell,fmt);
        try { return LocalDate.parse(s); }
        catch (RuntimeException ignored) {
            try { return LocalDate.parse(s,DMY); }
            catch (RuntimeException ex) { throw new IllegalArgumentException("Invalid date; use yyyy-MM-dd or dd-MM-yyyy."); }
        }
    }

    private static BigDecimal quantity(Cell cell, DataFormatter fmt) {
        if (cell == null || cell.getCellType() == CellType.BLANK) return BigDecimal.ZERO;
        String s = text(cell,fmt);
        if (s.isEmpty()) return BigDecimal.ZERO;
        try {
            BigDecimal d;
            if (cell.getCellType() == CellType.NUMERIC)
                d = BigDecimal.valueOf(cell.getNumericCellValue());
            else {
                if (!s.matches("[0-9]+(\\.[0-9]+)?")) throw new NumberFormatException();
                d = new BigDecimal(s);
            }
            d = d.stripTrailingZeros();
            if (d.signum() < 0 || d.scale() > 3 || d.precision()-d.scale() > 12)
                throw new NumberFormatException();
            return d;
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("Quantity must be nonnegative with at most 12 integer digits and 3 decimals.");
        }
    }
}
