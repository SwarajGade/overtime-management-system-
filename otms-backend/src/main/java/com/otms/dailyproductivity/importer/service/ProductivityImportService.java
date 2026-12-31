package com.otms.dailyproductivity.importer.service;

import com.otms.assignment.service.AssignmentAccessService;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.dailyproductivity.importer.dto.ProductivityImportDtos.*;
import com.otms.dailyproductivity.importer.parser.ProductivityWorkbookParser;
import com.otms.dailyproductivity.importer.parser.ProductivityWorkbookParser.Worker;
import com.otms.dailyproductivity.importer.parser.ProductivityWorkbookParser.WorkType;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.OffsetDateTime;
import java.util.*;

@Service
public class ProductivityImportService {
    private static final int MAX_BYTES = 10 * 1024 * 1024;
    private final JdbcTemplate jdbc;
    private final ProductivityWorkbookParser parser;
    private final AssignmentAccessService access;

    public ProductivityImportService(JdbcTemplate jdbc, ProductivityWorkbookParser parser,
                                     AssignmentAccessService access) {
        this.jdbc = jdbc;
        this.parser = parser;
        this.access = access;
    }

    private record Upload(byte[] bytes, String fileName, String hash) {}
    private record Existing(long id, long actor, String hash, int rows, int entries) {}

    private Upload upload(MultipartFile file) {
        if (file == null || file.isEmpty() || file.getSize() > MAX_BYTES)
            throw new BusinessException("Select a nonempty .xlsx file up to 10 MB.");
        String name = Objects.toString(file.getOriginalFilename(),"production.xlsx")
                .replace('\\','/');
        name = name.substring(name.lastIndexOf('/')+1);
        if (name.length() > 255 || !name.toLowerCase(Locale.ROOT).endsWith(".xlsx"))
            throw new BusinessException("Only .xlsx workbooks are supported.");
        try {
            byte[] bytes = file.getBytes();
            if (bytes.length > MAX_BYTES) throw new BusinessException("Workbook exceeds 10 MB.");
            String hash = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
            return new Upload(bytes,name,hash);
        } catch (IOException | NoSuchAlgorithmException ex) {
            throw new BusinessException("Unable to read workbook.");
        }
    }

    private List<Worker> workers() {
        return jdbc.query("""
            SELECT e.id, e.employee_code, e.full_name, d.id department_id,
                   d.code department_code, d.name department_name
            FROM employees e JOIN departments d ON d.id=e.department_id
            WHERE e.active AND e.is_main_kariger AND d.active AND d.is_cell
            """, (rs,n) -> new Worker(rs.getLong("id"),rs.getString("employee_code"),
                rs.getString("full_name"),rs.getLong("department_id"),
                rs.getString("department_code"),rs.getString("department_name")));
    }

    private List<WorkType> types() {
        return jdbc.query("""
            SELECT id,name,target FROM productivity_work_types WHERE active ORDER BY name,id
            """,(rs,n) -> new WorkType(rs.getLong("id"),rs.getString("name"),rs.getBigDecimal("target")));
    }

    private boolean duplicate(String hash) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS(SELECT 1 FROM daily_productivity_imports WHERE file_hash=?)",
                Boolean.class,hash));
    }

    @Transactional(readOnly=true)
    public Preview preview(MultipartFile file) {
        Upload u = upload(file);
        var result = parser.parse(u.bytes(),workers(),types());
        return new Preview(UUID.randomUUID().toString(),u.hash(),u.fileName(),result.rows(),
                result.entries().size(),result.issueCount(),duplicate(u.hash()),
                result.entries().stream().limit(200).toList(),result.issues());
    }

    private void lock(String key) {
        // All imports take the batch lock before the file lock. PostgreSQL releases both on commit/rollback.
        jdbc.queryForList("SELECT pg_advisory_xact_lock(hashtextextended(?, 0))",key);
    }

    @Transactional
    public Receipt confirm(MultipartFile file, String batchReference, String expectedHash,
                           boolean allowDuplicateFile) {
        Upload u = upload(file);
        String ref;
        try { ref = UUID.fromString(batchReference).toString(); }
        catch (RuntimeException ex) { throw new BusinessException("Invalid batch reference; preview again."); }
        if (!u.hash().equalsIgnoreCase(expectedHash))
            throw new ConflictException("Workbook changed since preview; preview again.");

        long actor = access.getCurrentUserId();
        lock("dp-batch:"+ref);
        List<Existing> prior = jdbc.query("""
            SELECT id,imported_by,file_hash,total_rows,total_entries
            FROM daily_productivity_imports WHERE batch_reference=?
            """,(rs,n) -> new Existing(rs.getLong("id"),rs.getLong("imported_by"),
                rs.getString("file_hash"),rs.getInt("total_rows"),rs.getInt("total_entries")),ref);
        if (!prior.isEmpty()) {
            Existing e = prior.get(0);
            if (e.actor()!=actor || !e.hash().equals(u.hash()))
                throw new ConflictException("Batch reference already used.");
            return new Receipt(e.id(),ref,e.rows(),e.entries(),true);
        }
        lock("dp-file:"+u.hash());
        if (duplicate(u.hash()) && !allowDuplicateFile)
            throw new ConflictException("Identical workbook already imported. Review history before confirming a distinct batch.");

        // Server-side validation is performed again; client-provided preview records are never trusted.
        var result = parser.parse(u.bytes(),workers(),types());
        if (result.issueCount()!=0 || result.entries().isEmpty())
            throw new BusinessException("Workbook has validation errors; preview and correct it.");

        Long id = jdbc.queryForObject("""
            INSERT INTO daily_productivity_imports
            (batch_reference,file_name,file_hash,imported_by,total_rows,total_entries)
            VALUES (?,?,?,?,?,?) RETURNING id
            """,Long.class, ref,u.fileName(),u.hash(),actor,result.rows(),result.entries().size());

        jdbc.batchUpdate("""
            INSERT INTO daily_productivity_entries
            (import_id,production_date,department_id,main_kariger_id,work_type_id,quantity,target_snapshot)
            VALUES (?,?,?,?,?,?,?)
            """,result.entries(),500,(ps,e) -> {
                ps.setLong(1,Objects.requireNonNull(id));
                ps.setObject(2,e.productionDate());
                ps.setLong(3,e.departmentId());
                ps.setLong(4,e.mainKarigerId());
                ps.setLong(5,e.workTypeId());
                ps.setBigDecimal(6,e.quantity());
                ps.setBigDecimal(7,e.target());
            });
        return new Receipt(Objects.requireNonNull(id),ref,result.rows(),result.entries().size(),false);
    }

    @Transactional(readOnly=true)
    public List<History> history() {
        return jdbc.query("""
            SELECT id,batch_reference,file_name,imported_by,imported_at,total_rows,total_entries
            FROM daily_productivity_imports ORDER BY id DESC LIMIT 100
            """,(rs,n) -> new History(rs.getLong("id"),rs.getString("batch_reference"),
                rs.getString("file_name"),rs.getLong("imported_by"),
                rs.getObject("imported_at",OffsetDateTime.class),
                rs.getInt("total_rows"),rs.getInt("total_entries")));
    }

    @Transactional(readOnly=true)
    public byte[] template() {
        List<WorkType> work = types();
        if (work.isEmpty() || work.size()+4 > ProductivityWorkbookParser.MAX_COLS)
            throw new BusinessException("Configure 1 to 96 active work types.");
        Set<String> headers = new HashSet<>();
        for (WorkType t : work) {
            if (ProductivityWorkbookParser.reservedHeader(t.name()) ||
                !headers.add(ProductivityWorkbookParser.key(t.name())))
                throw new BusinessException("Work type names conflict with template headers.");
        }
        try (Workbook book = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = book.createSheet("Production");
            Row header = sheet.createRow(0);
            String[] fixed = {"Date","Cell","Punch No.","Main Kariger"};
            Font font=book.createFont(); font.setBold(true);
            CellStyle style=book.createCellStyle(); style.setFont(font);
            CellStyle text=book.createCellStyle(); text.setDataFormat(book.createDataFormat().getFormat("@"));
            for(int i=0;i<fixed.length;i++) {
                Cell c=header.createCell(i); c.setCellValue(fixed[i]); c.setCellStyle(style);
                sheet.setColumnWidth(i, (i==3?28:17)*256);
                sheet.setDefaultColumnStyle(i,text);
            }
            for(int i=0;i<work.size();i++) {
                Cell c=header.createCell(i+4); c.setCellValue(work.get(i).name()); c.setCellStyle(style);
                sheet.setColumnWidth(i+4,18*256);
            }
            sheet.createFreezePane(4,1);
            book.write(out);
            return out.toByteArray();
        } catch (IOException ex) {
            throw new BusinessException("Unable to create Excel template.");
        }
    }
    private void requireDepartmentAccess(List<Worker> workers) {
    workers.stream()
            .map(Worker::departmentId)
            .distinct()
            .forEach(access::requireDepartmentAccess);
}
}
