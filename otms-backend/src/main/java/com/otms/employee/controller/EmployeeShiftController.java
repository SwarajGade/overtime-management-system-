package com.otms.employee.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.common.exception.BusinessException;
import com.otms.employee.entity.Shift;
import com.otms.employee.repository.ShiftRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import com.otms.sanghi.security.PermissionCodes;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.time.LocalTime;
import java.util.List;

@RestController
@RequestMapping("/api/v1/employee-shifts")
@RequiredArgsConstructor
public class EmployeeShiftController {
    private final ShiftRepository shifts;

    public record ShiftResponse(Long id, String code, String name, LocalTime startTime, LocalTime endTime, boolean active) {
        static ShiftResponse from(Shift shift) {
            return new ShiftResponse(shift.getId(), shift.getCode(), shift.getName(),
                    shift.getStartTime(), shift.getEndTime(), shift.isActive());
        }
    }
    public record CreateRequest(@NotBlank @Size(max = 30) String code, @NotBlank @Size(max = 100) String name,
                                @NotNull LocalTime startTime, @NotNull LocalTime endTime) {}
    public record UpdateRequest(@NotBlank @Size(max = 100) String name,
                                @NotNull LocalTime startTime, @NotNull LocalTime endTime) {}
    public record StatusRequest(boolean active) {}

    @GetMapping
    @PreAuthorize("hasAnyAuthority('" + PermissionCodes.EMPLOYEE_VIEW + "', '" + PermissionCodes.EMPLOYEE_CREATE + "', '" + PermissionCodes.EMPLOYEE_UPDATE + "')")
    public ApiResponse<List<ShiftResponse>> list() {
        return ApiResponse.success("Shifts retrieved", shifts.findAllByOrderByNameAsc().stream().map(ShiftResponse::from).toList());
    }

    @PostMapping
    @Transactional
    @PreAuthorize("hasAuthority('" + PermissionCodes.EMPLOYEE_UPDATE + "')")
    public ResponseEntity<ApiResponse<ShiftResponse>> create(@Valid @RequestBody CreateRequest request) {
        validateTimes(request.startTime(), request.endTime());
        String code = request.code().trim().toUpperCase(java.util.Locale.ROOT);
        if (!code.matches("[A-Z0-9_-]{2,30}")) throw new BusinessException("Shift code must use letters, numbers, _ or -");
        if (shifts.existsByCodeIgnoreCase(code)) throw new BusinessException("Shift code already exists");
        Shift shift = new Shift();
        shift.setCode(code);
        shift.setName(request.name().trim());
        shift.setStartTime(request.startTime());
        shift.setEndTime(request.endTime());
        shift.setActive(true);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Shift created", ShiftResponse.from(shifts.saveAndFlush(shift))));
    }

    @PutMapping("/{id}")
    @Transactional
    @PreAuthorize("hasAuthority('" + PermissionCodes.EMPLOYEE_UPDATE + "')")
    public ApiResponse<ShiftResponse> update(@PathVariable Long id, @Valid @RequestBody UpdateRequest request) {
        validateTimes(request.startTime(), request.endTime());
        Shift shift = find(id);
        shift.setName(request.name().trim());
        shift.setStartTime(request.startTime());
        shift.setEndTime(request.endTime());
        return ApiResponse.success("Shift updated", ShiftResponse.from(shifts.saveAndFlush(shift)));
    }

    @PatchMapping("/{id}/status")
    @Transactional
    @PreAuthorize("hasAuthority('" + PermissionCodes.EMPLOYEE_UPDATE + "')")
    public ApiResponse<ShiftResponse> status(@PathVariable Long id, @RequestBody StatusRequest request) {
        Shift shift = find(id);
        if (!request.active() && "GENERAL".equals(shift.getCode()))
            throw new BusinessException("General shift must remain active as the default");
        shift.setActive(request.active());
        return ApiResponse.success("Shift status updated", ShiftResponse.from(shifts.saveAndFlush(shift)));
    }

    private Shift find(Long id) {
        return shifts.findById(id).orElseThrow(() -> new BusinessException("Shift not found"));
    }
    private void validateTimes(LocalTime start, LocalTime end) {
        if (start.equals(end)) throw new BusinessException("Shift start and end times must differ");
    }
}
