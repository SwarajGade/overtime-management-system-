package com.otms.sanghi.user.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.sanghi.audit.service.AuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/users/{userId}/permissions")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class UserPermissionController {
    private final JdbcTemplate jdbc;
    private final AuditService audit;

    public record GrantRequest(List<Long> permissionIds) {}

    @GetMapping
    public ApiResponse<List<Long>> list(@PathVariable Long userId) {
        requireUser(userId);
        return ApiResponse.success("User permissions retrieved", jdbc.queryForList(
                "select permission_id from user_permissions where user_id=? order by permission_id", Long.class, userId));
    }

    @PutMapping
    @Transactional
    public ApiResponse<List<Long>> replace(@PathVariable Long userId, @RequestBody GrantRequest request) {
        requireUser(userId);
        if (request.permissionIds() == null) throw new BusinessException("Permission list is required");
        var ids = request.permissionIds().stream().distinct().toList();
        if (ids.stream().anyMatch(id -> id == null || id <= 0)) throw new BusinessException("Invalid permission ID");
        for (Long id : ids) {
            Boolean active = jdbc.queryForObject("select exists(select 1 from permissions where id=? and active)", Boolean.class, id);
            if (!Boolean.TRUE.equals(active)) throw new BusinessException("Select active permissions only");
        }
        jdbc.update("delete from user_permissions where user_id=?", userId);
        for (Long id : ids) jdbc.update("insert into user_permissions(user_id,permission_id) values (?,?)", userId, id);
        audit.record("USER_PERMISSIONS_UPDATE", "USER", userId, "Assigned " + ids.size() + " direct permissions");
        return list(userId);
    }

    private void requireUser(Long id) {
        Boolean exists = jdbc.queryForObject("""
                select exists(select 1 from users u where u.id=? and not exists (
                    select 1 from user_roles ur join roles r on r.id=ur.role_id
                    where ur.user_id=u.id and r.code='SUPER_ADMIN'))
                """, Boolean.class, id);
        if (!Boolean.TRUE.equals(exists)) throw new ResourceNotFoundException("User not found");
    }
}
