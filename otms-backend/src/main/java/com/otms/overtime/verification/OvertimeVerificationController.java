package com.otms.overtime.verification;

import com.otms.common.dto.ApiResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

@RestController
@RequestMapping("/api/v1/verification")
@RequiredArgsConstructor
public class OvertimeVerificationController {
    private final OvertimeVerificationService service;

    public record RequestSummary(Long id, LocalDate workDate, String departmentName, int employeeCount,
            boolean verified) {
    }

    public record EmployeeLine(Long itemId, Long employeeId, String employeeCode, String employeeName,
            int plannedMinutes, BigDecimal monthlySalaryInr, Integer completedMinutes,
            BigDecimal earningsInr, LocalDateTime plannedStartAt, LocalDateTime plannedEndAt,
            LocalDateTime actualLoginAt, LocalDateTime actualLogoutAt, LocalDateTime shiftEndAt,
            int overtimeGraceMinutes) {
    }

    public record Detail(Long requestId, LocalDate workDate, String departmentName, boolean verified,
            List<EmployeeLine> employees) {
    }

    public record CompletedLine(@NotNull @Positive Long itemId, @NotNull @Min(0) Integer completedMinutes,
            LocalDateTime actualLoginAt, LocalDateTime actualLogoutAt) {
    }

    public record VerifyRequest(@NotEmpty List<@Valid CompletedLine> employees) {
    }

    public record ImportLine(Long itemId, String employeeCode, String employeeName,
            LocalDateTime loginAt, LocalDateTime logoutAt, int completedMinutes,
            BigDecimal earningsInr) {
    }

    public record ImportPreview(List<ImportLine> employees, List<String> errors) {
    }

    @GetMapping
    @PreAuthorize("hasAuthority('OT_VERIFICATION_VIEW')")
    public ApiResponse<List<RequestSummary>> list() {
        return ApiResponse.success("Approved OT awaiting verification", service.list());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('OT_VERIFICATION_VIEW')")
    public ApiResponse<Detail> detail(@PathVariable Long id) {
        return ApiResponse.success("OT verification details", service.detail(id));
    }

    @PostMapping("/{id}")
    @PreAuthorize("hasAuthority('OT_VERIFICATION_UPDATE')")
    public ApiResponse<Detail> verify(@PathVariable Long id, @Valid @RequestBody VerifyRequest request) {
        return ApiResponse.success("OT verified", service.verify(id, request));
    }

    @PostMapping(path = "/{id}/import", consumes = "multipart/form-data")
    @PreAuthorize("hasAuthority('OT_VERIFICATION_UPDATE')")
    public ApiResponse<ImportPreview> importAttendance(@PathVariable Long id,
            @RequestPart("file") org.springframework.web.multipart.MultipartFile file) {
        return ApiResponse.success("Attendance preview ready", service.importAttendance(id, file));
    }

    @GetMapping("/{id}/template")
    @PreAuthorize("hasAuthority('OT_VERIFICATION_VIEW')")
    public org.springframework.http.ResponseEntity<byte[]> template(@PathVariable Long id) {
        byte[] bytes = service.template(id);
        return org.springframework.http.ResponseEntity.ok()
                .header("Content-Disposition", "attachment; filename=ot-attendance-" + id + ".xlsx")
                .contentType(org.springframework.http.MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(bytes);
    }

    @GetMapping("/{id}/export")
    @PreAuthorize("hasAuthority('OT_VERIFICATION_VIEW')")
    public ResponseEntity<byte[]> exportVerifiedExcel(@PathVariable Long id) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=ot-verification-" + id + ".xlsx")
                .contentType(MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(service.exportVerifiedExcel(id));
    }
}
