package com.otms.performance.evaluation;

import com.otms.common.dto.ApiResponse;
import com.otms.performance.evaluation.EmployeeEvaluationRepository.Report;
import com.otms.performance.evaluation.EmployeeEvaluationRepository.Summary;
import com.otms.performance.evaluation.EmployeeEvaluationService.Preview;
import com.otms.performance.evaluation.EmployeeEvaluationService.Receipt;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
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

import java.util.List;

@RestController
@RequestMapping("/api/v1/performance/evaluations")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class EmployeeEvaluationController {
    private final EmployeeEvaluationService service;

    @GetMapping("/template")
    public ResponseEntity<byte[]> template() {
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=performance-evaluation-template.xlsx")
                .body(service.template());
    }

    @PostMapping(value="/preview",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<Preview> preview(@RequestPart("file") MultipartFile file) {
        return ApiResponse.success("Evaluation previewed",service.preview(file));
    }

    @PostMapping(value="/confirm",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<Receipt> confirm(@RequestPart("file") MultipartFile file,
                                        @RequestParam String fileHash) {
        return ApiResponse.success("Evaluation imported",service.confirm(file,fileHash));
    }

    @GetMapping
    public ApiResponse<List<Summary>> recent() {
        return ApiResponse.success("Evaluation reports retrieved",service.recent());
    }

    @GetMapping("/{id}")
    public ApiResponse<Report> report(@PathVariable long id) {
        return ApiResponse.success("Evaluation report retrieved",service.report(id));
    }
}
