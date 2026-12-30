package com.otms.performance.importer;

import com.otms.common.dto.ApiResponse;
import com.otms.performance.evaluation.EmployeeEvaluationRepository.Report;
import com.otms.performance.importer.EmployeePerformanceImportRepository.Batch;
import com.otms.performance.importer.EmployeePerformanceImportService.Preview;
import com.otms.performance.importer.EmployeePerformanceImportService.Receipt;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.HttpHeaders;
import java.util.List;

@RestController
@RequestMapping("/api/v1/performance/employee-import")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class EmployeePerformanceImportController {
    private final EmployeePerformanceImportService service;

    @PostMapping(value = "/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<Preview> preview(@RequestPart("file") MultipartFile file) {
        return ApiResponse.success("Performance workbook previewed", service.preview(file));
    }

    @PostMapping(value = "/confirm", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<Receipt> confirm(@RequestPart("file") MultipartFile file,
            @RequestParam String fileHash) {
        return ApiResponse.success("Performance workbook imported", service.confirm(file, fileHash));
    }

    @GetMapping("/history")
    public ApiResponse<List<Batch>> history() {
        return ApiResponse.success("Recent performance imports retrieved", service.recent());
    }

    @GetMapping("/template")
    public ResponseEntity<byte[]> template() {

        byte[] workbook = service.template();

        return ResponseEntity.ok()
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"employee-performance-template.xlsx\"")
                .contentType(MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .contentLength(workbook.length)
                .body(workbook);
    }

    @GetMapping("/employee/{employeeId}")
    public ApiResponse<List<EmployeePerformanceChartDto>> getEmployeePerformance(
            @PathVariable long employeeId) {
        return ApiResponse.success(
                "Employee performance retrieved successfully",
                service.findEmployeePerformance(employeeId));
    }
}
