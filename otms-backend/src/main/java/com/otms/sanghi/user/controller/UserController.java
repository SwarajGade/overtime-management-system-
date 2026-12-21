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
public class UserController {

        private final UserService userService;
        private final UserRoleService userRoleService;

        @GetMapping("/role-options")
        @PreAuthorize("hasAuthority('USER_VIEW')")
        public ApiResponse<List<UserService.RoleFilterOption>> roleFilterOptions() {
                return ApiResponse.success("Role filter options retrieved", userService.roleFilterOptions());
        }

        @PostMapping
        @PreAuthorize("hasAuthority('USER_CREATE')")
        public ResponseEntity<ApiResponse<UserResponse>> createUser(
                        @Valid @RequestBody CreateUserRequest request) {

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(ApiResponse.success("User created successfully",
                                                userService.createUser(request)));
        }

        @GetMapping
        @PreAuthorize("hasAuthority('USER_VIEW')")
        public ApiResponse<Page<UserResponse>> getAllUsers(

                        @RequestParam(required = false) String search,
                        @RequestParam(required = false) RoleType role,
                        @RequestParam(required = false) Long roleId,
                        @RequestParam(required = false) Boolean unassigned,
                        @RequestParam(required = false) Boolean active,
                        @PageableDefault(size = 20, sort = "id") Pageable pageable) {

                return ApiResponse.success(
                                "Users retrieved successfully",
                                userService.getAllUsers(search,role, roleId, unassigned,
                                                active,pageable));
        }

        @GetMapping("/{id}")
        @PreAuthorize("hasAuthority('USER_VIEW')")
        public ApiResponse<UserResponse> getUserById(
                        @PathVariable Long id) {

                return ApiResponse.success(
                                "User retrieved successfully",
                                userService.getUserById(id));
        }

        @PutMapping("/{id}")
        @PreAuthorize("hasAuthority('USER_UPDATE')")
        public ApiResponse<UserResponse> updateUser(
                        @PathVariable Long id,
                        @Valid @RequestBody UpdateUserRequest request) {

                return ApiResponse.success(
                                "User updated successfully",
                                userService.updateUser(id, request));
        }

        @PatchMapping("/{id}/status")
        @PreAuthorize("hasAuthority('USER_STATUS_UPDATE')")
        public ApiResponse<UserResponse> updateUserStatus(
                        @PathVariable Long id,
                        @Valid @RequestBody UpdateUserStatusRequest request) {

                return ApiResponse.success(
                                "User status updated successfully",
                                userService.updateUserStatus(id, request));
        }

        @PatchMapping("/{id}/password")
        @PreAuthorize("hasAuthority('USER_PASSWORD_RESET')")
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
