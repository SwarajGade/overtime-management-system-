package com.otms.sanghi.user.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.common.enums.RoleType;
import com.otms.sanghi.role.dto.AssignRolesRequest;
import com.otms.sanghi.role.service.UserRoleService;
import com.otms.sanghi.user.dto.*;
import com.otms.sanghi.user.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
public class UserController {

        private final UserService userService;
        private final UserRoleService userRoleService;

        @GetMapping("/available-employees")
        public ApiResponse<List<AvailableEmployeeResponse>> availableEmployees() {
                return ApiResponse.success("Available employees retrieved", userService.availableEmployees());
        }

        @PutMapping("/{id}/employee")
        @PreAuthorize("hasRole('SUPER_ADMIN')")
        public ApiResponse<UserResponse> linkEmployee(@PathVariable Long id, @Valid @RequestBody LinkEmployeeRequest request) {
                return ApiResponse.success("Employee linked successfully", userService.linkEmployee(id, request));
        }

        @PostMapping
        public ResponseEntity<ApiResponse<UserResponse>> createUser(
                        @Valid @RequestBody CreateUserRequest request) {

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(ApiResponse.success("User created successfully",
                                                userService.createUser(request)));
        }

        @GetMapping
        public ApiResponse<Page<UserResponse>> getAllUsers(
                        @RequestParam(required = false) String search,
                        @RequestParam(required = false) RoleType role,
                        @RequestParam(required = false) Boolean active,
                        @PageableDefault(size = 20, sort = "id") Pageable pageable) {

                return ApiResponse.success(
                                "Users retrieved successfully",
                                userService.getAllUsers(search, role, active, pageable));
        }

        @GetMapping("/{id}")
        public ApiResponse<UserResponse> getUserById(
                        @PathVariable Long id) {

                return ApiResponse.success(
                                "User retrieved successfully",
                                userService.getUserById(id));
        }

        @PutMapping("/{id}")
        public ApiResponse<UserResponse> updateUser(
                        @PathVariable Long id,
                        @Valid @RequestBody UpdateUserRequest request) {

                return ApiResponse.success(
                                "User updated successfully",
                                userService.updateUser(id, request));
        }

        @PatchMapping("/{id}/status")
        public ApiResponse<UserResponse> updateUserStatus(
                        @PathVariable Long id,
                        @Valid @RequestBody UpdateUserStatusRequest request) {

                return ApiResponse.success(
                                "User status updated successfully",
                                userService.updateUserStatus(id, request));
        }

        @PatchMapping("/{id}/password")
        public ApiResponse<Void> resetPassword(
                        @PathVariable Long id,
                        @Valid @RequestBody ResetPasswordRequest request) {

                userService.resetPassword(id, request);

                return ApiResponse.success(
                                "Password reset successfully");
        }

        @PutMapping("/{id}/roles")
        @PreAuthorize("hasRole('SUPER_ADMIN')")
        public ResponseEntity<Void> assignRoles(

                        @PathVariable Long id,

                        @Valid @RequestBody AssignRolesRequest request) {

                userRoleService.assignRoles(id, request);

                return ResponseEntity.noContent().build();
        }

        @GetMapping("/{id}/roles")
        @PreAuthorize("hasRole('SUPER_ADMIN')")
        public List<Long> getRoleIds(@PathVariable Long id) {
                return userRoleService.getRoleIds(id);
        }
}
