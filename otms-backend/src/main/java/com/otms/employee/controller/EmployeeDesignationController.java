package com.otms.employee.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.common.exception.BusinessException;
import com.otms.employee.dto.EmployeeDesignationResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import com.otms.sanghi.security.PermissionCodes;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/employee-designations")
@RequiredArgsConstructor
public class EmployeeDesignationController {
    private final JdbcTemplate jdbc;

    public record NameRequest(@NotBlank @Size(max = 100) String name) {}
    public record StatusRequest(boolean active) {}

    @GetMapping
    @PreAuthorize("hasAnyAuthority('" + PermissionCodes.EMPLOYEE_VIEW + "', '" + PermissionCodes.EMPLOYEE_CREATE + "', '" + PermissionCodes.EMPLOYEE_UPDATE + "')")
    public ApiResponse<List<EmployeeDesignationResponse>> list() {
        return ApiResponse.success("Designations retrieved", jdbc.query(
                "SELECT id, name, active FROM employee_designations ORDER BY lower(name)",
                (rs, row) -> new EmployeeDesignationResponse(rs.getLong("id"), rs.getString("name"), rs.getBoolean("active"))));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('" + PermissionCodes.EMPLOYEE_UPDATE + "')")
    public ResponseEntity<ApiResponse<EmployeeDesignationResponse>> create(@Valid @RequestBody NameRequest request) {
        String name = request.name().trim();
        if (name.isEmpty()) throw new BusinessException("Designation name is required");
        try {
            Long id = jdbc.queryForObject(
                    "INSERT INTO employee_designations (name) VALUES (?) RETURNING id", Long.class, name);
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                    "Designation created", new EmployeeDesignationResponse(id, name, true)));
        } catch (DuplicateKeyException exception) {
            throw new BusinessException("Designation already exists");
        }
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('" + PermissionCodes.EMPLOYEE_UPDATE + "')")
    public ApiResponse<Void> updateStatus(@PathVariable long id, @RequestBody StatusRequest request) {
        int updated = jdbc.update("UPDATE employee_designations SET active = ? WHERE id = ?", request.active(), id);
        if (updated == 0) throw new BusinessException("Designation not found");
        return ApiResponse.success("Designation status updated");
    }
}
