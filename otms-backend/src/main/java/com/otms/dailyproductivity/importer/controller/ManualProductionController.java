package com.otms.dailyproductivity.importer.controller;

import com.otms.dailyproductivity.importer.dto.ManualProductionRequest;
import com.otms.dailyproductivity.importer.service.ManualProductionWorkbookService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/daily-productivity/import")
@PreAuthorize("hasAuthority('DEPARTMENT_VIEW') and hasAuthority('EMPLOYEE_VIEW') and hasAuthority('WORKFORCE_SCOPE_ALL')")
public class ManualProductionController {
    private final ManualProductionWorkbookService service;

    public ManualProductionController(ManualProductionWorkbookService service) {
        this.service = service;
    }

    @PostMapping(value="/manual-workbook", consumes=MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<byte[]> manualWorkbook(@Valid @RequestBody ManualProductionRequest request) {
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
            .header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=manual-production.xlsx")
            .body(service.workbook(request));
    }
}
