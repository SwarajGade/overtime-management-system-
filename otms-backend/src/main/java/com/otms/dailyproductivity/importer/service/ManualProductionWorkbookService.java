package com.otms.dailyproductivity.importer.service;

import com.otms.common.exception.BusinessException;
import com.otms.dailyproductivity.importer.dto.ManualProductionRequest;
import com.otms.dailyproductivity.importer.parser.ProductivityWorkbookParser;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

/**
 * Converts a manual batch to the existing importer input contract.
 * Does not insert any batch or production entries; the existing preview/confirm
 * APIs remain authoritative and revalidate against current master data.
 */
@Service
@Transactional(readOnly=true)
public class ManualProductionWorkbookService {
    private final JdbcTemplate jdbc;

    public ManualProductionWorkbookService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private record Worker(long id, String code, String name, String cellCode) {}
    private record WorkType(long id, String name) {}

    public byte[] workbook(ManualProductionRequest request) {
        if (request == null || request.productionDate() == null ||
                request.productionDate().isAfter(LocalDate.now(ZoneId.of("Asia/Kolkata"))))
            throw new BusinessException("Select a valid production date, today or earlier.");

        List<Worker> workers = jdbc.query("""
                SELECT e.id,e.employee_code,e.full_name,d.code AS cell_code
                FROM employees e JOIN departments d ON d.id=e.department_id
                WHERE d.id=? AND d.active AND d.is_cell AND e.active AND e.is_main_kariger
                """, (rs,i) -> new Worker(rs.getLong("id"),rs.getString("employee_code"),
                rs.getString("full_name"),rs.getString("cell_code")), request.departmentId());
        Map<Long,Worker> byId = new HashMap<>();
        workers.forEach(w -> byId.put(w.id(),w));

        List<WorkType> activeTypes = jdbc.query("""
                SELECT id,name FROM productivity_work_types WHERE active ORDER BY name,id
                """, (rs,i) -> new WorkType(rs.getLong("id"),rs.getString("name")));
        if (activeTypes.isEmpty() || activeTypes.size()+4 > ProductivityWorkbookParser.MAX_COLS)
            throw new BusinessException("Configure between 1 and 96 active work names.");

        Set<String> headers = new HashSet<>();
        Map<Long,Integer> typeColumns = new HashMap<>();
        for (int index=0;index<activeTypes.size();index++) {
            WorkType type=activeTypes.get(index);
            if (ProductivityWorkbookParser.reservedHeader(type.name()) ||
                !headers.add(ProductivityWorkbookParser.key(type.name())))
                throw new BusinessException("Work names conflict with Excel headers.");
            typeColumns.put(type.id(),index+4);
        }

        Set<Long> usedWorkers = new HashSet<>();
        try (Workbook book=new XSSFWorkbook(); ByteArrayOutputStream out=new ByteArrayOutputStream()) {
            Sheet sheet=book.createSheet("Production");
            Row header=sheet.createRow(0);
            String[] fixed={"Date","Cell","Punch No.","Main Kariger"};
            for(int i=0;i<fixed.length;i++) header.createCell(i).setCellValue(fixed[i]);
            for(int i=0;i<activeTypes.size();i++)
                header.createCell(i+4).setCellValue(activeTypes.get(i).name());

            int rowNumber=1;
            for (ManualProductionRequest.Row item : request.rows()) {
                Worker worker=byId.get(item.mainKarigerId());
                if (worker==null)
                    throw new BusinessException("Main Kariger is not active in the selected cell.");
                if (!usedWorkers.add(worker.id()))
                    throw new BusinessException("A Main Kariger may appear only once in a manual batch.");
                Map<Integer,BigDecimal> amounts=new HashMap<>();
                for(var quantity:item.quantities().entrySet()) {
                    Integer column=typeColumns.get(quantity.getKey());
                    if (column==null) throw new BusinessException("Selected work name is inactive or unknown.");
                    String value=quantity.getValue()==null?"":quantity.getValue().trim();
                    if (!value.matches("[0-9]{1,12}(\\.[0-9]{1,3})?"))
                        throw new BusinessException("Enter nonnegative quantities with up to 12 integer and 3 decimal digits.");
                    BigDecimal parsed=new BigDecimal(value);
                    if(parsed.signum()>0) amounts.put(column,parsed);
                }
                if(amounts.isEmpty()) continue;
                Row row=sheet.createRow(rowNumber++);
                row.createCell(0).setCellValue(request.productionDate().toString());
                row.createCell(1).setCellValue(worker.cellCode());
                row.createCell(2).setCellValue(worker.code());
                row.createCell(3).setCellValue(worker.name());
                amounts.forEach((col,amount)->row.createCell(col).setCellValue(amount.toPlainString()));
            }
            if(rowNumber==1) throw new BusinessException("Enter at least one positive production quantity.");
            book.write(out);
            return out.toByteArray();
        } catch(IOException ex) {
            throw new BusinessException("Unable to prepare manual production preview.");
        }
    }
}
