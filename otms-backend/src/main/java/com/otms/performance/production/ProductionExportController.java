package com.otms.performance.production;

import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.ss.usermodel.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.*;

@RestController
@RequestMapping("/api/v1/performance/production")
public class ProductionExportController {
    private final ProductionAccess access;
    private final ProductionService service;
    public ProductionExportController(ProductionAccess access,ProductionService service){this.access=access;this.service=service;}
    @GetMapping("/periods/{id}/export")
    public ResponseEntity<byte[]> export(@PathVariable("id") long id) throws IOException {
        access.read();
        // Require the operation permission without imposing global scope.
        access.requireExport();
        var data=service.detail(id);
        try(var book=new XSSFWorkbook();var bytes=new ByteArrayOutputStream()){
            var period=book.createSheet("Period");write(period,List.of(castMap(data.get("period"))));
            write(book.createSheet("Members"),castRows(data.get("members")));
            write(book.createSheet("Production"),castRows(data.get("entries")));
            write(book.createSheet("Groups"),castRows(data.get("groups")));
            write(book.createSheet("Calculation"),castRows(data.get("run")));
            book.write(bytes);
            return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=production-period-"+id+".xlsx")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")).body(bytes.toByteArray());
        }
    }
    @SuppressWarnings("unchecked") private static Map<String,Object> castMap(Object o){return (Map<String,Object>)o;}
    @SuppressWarnings("unchecked") private static List<Map<String,Object>> castRows(Object o){return (List<Map<String,Object>>)o;}
    private static void write(Sheet sheet,List<Map<String,Object>> data){
        if(data.isEmpty()){sheet.createRow(0).createCell(0).setCellValue("No data");return;}
        var columns=new ArrayList<>(data.getFirst().keySet());
        Row heading=sheet.createRow(0);
        for(int j=0;j<columns.size();j++){heading.createCell(j).setCellValue(columns.get(j));sheet.setColumnWidth(j,6000);}
        for(int i=0;i<data.size();i++){
            Row r=sheet.createRow(i+1);
            for(int j=0;j<columns.size();j++){
                Object v=data.get(i).get(columns.get(j)); if(v==null)continue;
                // Text keeps identifiers and arbitrary precision exact; no formulas.
                r.createCell(j).setCellValue(v.toString());
            }
        }
        sheet.createFreezePane(0,1);
    }
}
