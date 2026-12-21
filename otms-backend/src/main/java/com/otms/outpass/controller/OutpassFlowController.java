package com.otms.outpass.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.outpass.service.OutpassFlowService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import java.util.List;
import java.util.Map;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import com.otms.outpass.dto.GateScanRequest;

@RestController
@RequestMapping("/api/v1/outpass")
@RequiredArgsConstructor
public class OutpassFlowController {
    private final OutpassFlowService service;

    public record IssueRequest(@NotNull Long employeeId, @NotNull Long passTypeId,
            Integer allowedMinutes, String reason) {
    }

    public record DecisionRequest(String remarks, Long checkpointId, Boolean stampVerified) {
    }

    public record CheckpointRequest(String code, String name, String checkpointType, Boolean active, Long version) {
    }

    @GetMapping("/checkpoints")
    @PreAuthorize("hasAnyAuthority('OUTPASS_CHECKPOINT_VIEW','OUTPASS_CHECKPOINT_MANAGE','OUTPASS_VERIFY','OUTPASS_GATE')")
    public ApiResponse<List<Map<String, Object>>> checkpoints() {
        return ApiResponse.success("Checkpoints retrieved", service.checkpoints());
    }

    @PostMapping("/checkpoints")
    @PreAuthorize("hasAuthority('OUTPASS_CHECKPOINT_MANAGE')")
    public ApiResponse<Map<String, Object>> createCheckpoint(@RequestBody CheckpointRequest body) {
        return ApiResponse.success("Checkpoint created", service.createCheckpoint(body));
    }

    @PatchMapping("/checkpoints/{id}/status")
    @PreAuthorize("hasAuthority('OUTPASS_CHECKPOINT_MANAGE')")
    public ApiResponse<Map<String, Object>> checkpointStatus(@PathVariable Long id,
            @RequestBody CheckpointRequest body) {
        return ApiResponse.success("Checkpoint updated", service.checkpointStatus(id, body));
    }

    @PutMapping("/checkpoints/{id}")
    @PreAuthorize("hasAuthority('OUTPASS_CHECKPOINT_MANAGE')")
    public ApiResponse<Map<String, Object>> updateCheckpoint(@PathVariable Long id,
            @RequestBody CheckpointRequest body) {
        return ApiResponse.success("Checkpoint updated", service.updateCheckpoint(id, body));
    }

    @GetMapping("/employees")
    @PreAuthorize("hasAuthority('OUTPASS_REQUEST_CREATE')")
    public ApiResponse<List<Map<String, Object>>> employees(@RequestParam(defaultValue = "") String search) {
        return ApiResponse.success("Employees retrieved", service.employees(search));
    }

    @GetMapping("/requests")
    @PreAuthorize("hasAnyAuthority('OUTPASS_REQUEST_VIEW','OUTPASS_APPROVE','OUTPASS_VERIFY','OUTPASS_GATE')")
    public ApiResponse<List<Map<String, Object>>> requests(@RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String employeeCode) {
        return ApiResponse.success("Outpass requests retrieved",
                service.requests(status, page, fromDate, toDate, employeeCode));
    }

    @GetMapping("/reports")
    @PreAuthorize("hasAuthority('OUTPASS_REPORT_VIEW')")
    public ApiResponse<List<Map<String, Object>>> report(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String employeeCode) {
        return ApiResponse.success("Outpass report retrieved", service.report(fromDate, toDate, employeeCode, page));
    }

    @GetMapping("/requests/{id}")
    @PreAuthorize("hasAnyAuthority('OUTPASS_REQUEST_CREATE','OUTPASS_REQUEST_VIEW','OUTPASS_APPROVE','OUTPASS_VERIFY','OUTPASS_GATE','OUTPASS_REPORT_VIEW')")
    public ApiResponse<Map<String, Object>> request(@PathVariable Long id) {
        return ApiResponse.success("Outpass request retrieved", service.request(id));
    }

    @GetMapping(value = "/requests/{id}/qr", produces = MediaType.IMAGE_PNG_VALUE)
    @PreAuthorize("hasAuthority('OUTPASS_REQUEST_VIEW')")
    public byte[] qr(@PathVariable Long id) {
        return service.qr(id);
    }

    @GetMapping("/reports/export")
    @PreAuthorize("hasAuthority('OUTPASS_REPORT_EXPORT')")
    public ResponseEntity<byte[]> export(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String employeeCode) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=outpass-report.xlsx")
                .contentType(
                        MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(service.export(fromDate, toDate, employeeCode));
    }

    @GetMapping("/lookup")
    @PreAuthorize("hasAnyAuthority('OUTPASS_REQUEST_VIEW','OUTPASS_APPROVE','OUTPASS_VERIFY','OUTPASS_GATE')")
    public ApiResponse<Map<String, Object>> lookup(@RequestParam String passNumber) {
        return ApiResponse.success("Outpass request retrieved", service.lookup(passNumber));
    }

    @PostMapping("/requests")
    @PreAuthorize("hasAuthority('OUTPASS_REQUEST_CREATE')")
    public ApiResponse<Map<String, Object>> issue(@Valid @RequestBody IssueRequest body) {
        return ApiResponse.success("Outpass issued", service.issue(body));
    }

    @PostMapping("/requests/{id}/approve")
    @PreAuthorize("hasAuthority('OUTPASS_APPROVE')")
    public ApiResponse<Map<String, Object>> approve(@PathVariable Long id, @RequestBody DecisionRequest body) {
        return ApiResponse.success("Outpass approved",
                service.transition(id, "APPROVE", body.remarks(), body.checkpointId()));
    }

    @PostMapping("/requests/{id}/reject")
    @PreAuthorize("hasAuthority('OUTPASS_APPROVE')")
    public ApiResponse<Map<String, Object>> reject(@PathVariable Long id, @RequestBody DecisionRequest body) {
        return ApiResponse.success("Outpass rejected",
                service.transition(id, "REJECT", body.remarks(), body.checkpointId()));
    }

    @PostMapping("/requests/{id}/verify")
    @PreAuthorize("hasAuthority('OUTPASS_VERIFY')")
    public ApiResponse<Map<String, Object>> verify(@PathVariable Long id, @RequestBody DecisionRequest body) {
        return ApiResponse.success("Outpass verified",
                service.transition(id, "VERIFY", body.remarks(), body.checkpointId()));
    }

    @PostMapping("/requests/{id}/verify-reject")
    @PreAuthorize("hasAuthority('OUTPASS_VERIFY')")
    public ApiResponse<Map<String, Object>> rejectVerification(@PathVariable Long id,
            @RequestBody DecisionRequest body) {
        return ApiResponse.success("Outpass checking rejected",
                service.transition(id, "VERIFY_REJECT", body.remarks(), body.checkpointId()));
    }

    @PostMapping("/requests/{id}/out")
    @PreAuthorize("hasAuthority('OUTPASS_GATE')")
    public ApiResponse<Map<String, Object>> out(@PathVariable Long id, @RequestBody DecisionRequest body) {
        return ApiResponse.success("OUT recorded", service.transition(id, "OUT", body.remarks(), body.checkpointId(),
                Boolean.TRUE.equals(body.stampVerified())));
    }

    @PostMapping("/requests/{id}/in")
    @PreAuthorize("hasAuthority('OUTPASS_GATE')")
    public ApiResponse<Map<String, Object>> in(@PathVariable Long id, @RequestBody DecisionRequest body) {
        return ApiResponse.success("IN recorded", service.transition(id, "IN", body.remarks(), body.checkpointId()));
    }

    @PostMapping("/requests/{id}/cancel")
    @PreAuthorize("hasAuthority('OUTPASS_REQUEST_CANCEL')")
    public ApiResponse<Map<String, Object>> cancel(@PathVariable Long id, @RequestBody DecisionRequest body) {
        return ApiResponse.success("Outpass cancelled",
                service.transition(id, "CANCEL", body.remarks(), body.checkpointId()));
    }

    @GetMapping("/dashboard")
    @PreAuthorize("hasAuthority('OUTPASS_REPORT_VIEW')")
    public ApiResponse<Map<String, Object>> dashboard() {
        return ApiResponse.success("Outpass dashboard retrieved", service.dashboard());
    }

    @PostMapping("/gate/scan")
    @PreAuthorize("hasAuthority('OUTPASS_GATE')")
    public ApiResponse<Map<String, Object>> scanGate(
            @Valid @RequestBody GateScanRequest body) {

        return ApiResponse.success(
                "Gate movement recorded successfully",
                service.scanGate(body));
    }
}
