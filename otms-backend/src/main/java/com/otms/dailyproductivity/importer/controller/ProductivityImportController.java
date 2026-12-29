package com.otms.dailyproductivity.importer.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.dailyproductivity.importer.dto.ProductivityImportDtos.*;
import com.otms.dailyproductivity.importer.service.ProductivityImportService;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

@RestController
@RequestMapping("/api/v1/daily-productivity/import")
@PreAuthorize("hasAuthority('DEPARTMENT_VIEW') and hasAuthority('EMPLOYEE_VIEW') and hasAuthority('WORKFORCE_SCOPE_ALL')")
public class ProductivityImportController {
    private final ProductivityImportService service;
    public ProductivityImportController(ProductivityImportService service) { this.service = service; }

    @PostMapping(value="/preview", consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<Preview> preview(@RequestPart("file") MultipartFile file) {
        return ApiResponse.success("Production preview retrieved",service.preview(file));
    }

    @PostMapping(value="/confirm", consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<Receipt> confirm(@RequestPart("file") MultipartFile file,
            @RequestParam String batchReference, @RequestParam String fileHash,
            @RequestParam(defaultValue="false") boolean allowDuplicateFile) {
        return ApiResponse.success("Production batch confirmed",
                service.confirm(file,batchReference,fileHash,allowDuplicateFile));
    }

    @GetMapping("/history")
    public ApiResponse<List<History>> history() {
        return ApiResponse.success("Production history retrieved",service.history());
    }

    @GetMapping("/template")
    public ResponseEntity<byte[]> template() {
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
            .header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=daily-productivity-template.xlsx")
            .body(service.template());
    }
}
