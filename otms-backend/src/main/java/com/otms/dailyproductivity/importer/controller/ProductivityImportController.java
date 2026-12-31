
package com.otms.dailyproductivity.importer.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.dailyproductivity.importer.dto.ProductivityImportDtos.History;
import com.otms.dailyproductivity.importer.dto.ProductivityImportDtos.Preview;
import com.otms.dailyproductivity.importer.dto.ProductivityImportDtos.Receipt;
import com.otms.dailyproductivity.importer.service.ProductivityImportService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/daily-productivity/import")
@RequiredArgsConstructor
public class ProductivityImportController {

    private static final MediaType EXCEL_MEDIA_TYPE = MediaType.parseMediaType(
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final ProductivityImportService service;

    @PostMapping(value = "/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAuthority('DAILY_PRODUCTIVITY_IMPORT')")
    public ApiResponse<Preview> preview(
            @RequestPart("file") MultipartFile file) {

        return ApiResponse.success(
                "Production preview retrieved successfully",
                service.preview(file));
    }

    @PostMapping(value = "/confirm", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAuthority('DAILY_PRODUCTIVITY_IMPORT')")
    public ApiResponse<Receipt> confirm(
            @RequestPart("file") MultipartFile file,
            @RequestParam String batchReference,
            @RequestParam String fileHash,
            @RequestParam(defaultValue = "false") boolean allowDuplicateFile) {

        return ApiResponse.success(
                "Production batch confirmed successfully",
                service.confirm(
                        file,
                        batchReference,
                        fileHash,
                        allowDuplicateFile));
    }

    @GetMapping("/history")
    @PreAuthorize("hasAuthority('DAILY_PRODUCTIVITY_HISTORY_VIEW')")
    public ApiResponse<List<History>> history() {

        return ApiResponse.success(
                "Production history retrieved successfully",
                service.history());
    }

    @GetMapping("/template")
    @PreAuthorize("hasAuthority('DAILY_PRODUCTIVITY_IMPORT')")
    public ResponseEntity<byte[]> template() {

        return ResponseEntity.ok()
                .contentType(EXCEL_MEDIA_TYPE)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=daily-productivity-template.xlsx")
                .body(service.template());
    }
}
