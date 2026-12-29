package com.otms.excelimporter.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.excelimporter.dto.ExcelPreviewResponse;
import com.otms.excelimporter.service.ExcelImportService;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/excel-import")
public class ExcelImportController {
    private final ExcelImportService service;

    public ExcelImportController(ExcelImportService service) {
        this.service = service;
    }

    @PostMapping(value = "/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<ExcelPreviewResponse> preview(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "sheetIndex", defaultValue = "0") int sheetIndex,
            @RequestParam(value = "headerRow", defaultValue = "1") int headerRow,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "requiredColumns", required = false) List<String> requiredColumns) {
        return ApiResponse.success("Excel preview generated.",
                service.preview(file, sheetIndex, headerRow, page, requiredColumns));
    }
}
