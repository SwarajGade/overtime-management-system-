package com.otms.security;

import com.otms.user.entity.User;
import lombok.Getter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

@Service
public class AccessScopeService {

    @Getter
    @Value("${otms.access-control.scope-enforcement:false}")
    private boolean scopeEnforcement;

    public boolean isOverallAdmin(User user) {
        return "admin".equals(user.getUsername());
    }

    public void requireDepartment(User user, Long departmentId) {
        if (scopeEnforcement && !isOverallAdmin(user)
                && !user.getAccessDepartmentIds().contains(departmentId)) {
            throw new AccessDeniedException("Department access denied");
        }
    }

    public void requireEmployee(User user, Long departmentId, Long employeeId) {
        requireDepartment(user, departmentId);
        if (scopeEnforcement && !isOverallAdmin(user)
                && !user.getAccessEmployeeIds().contains(employeeId)) {
            throw new AccessDeniedException("Employee access denied");
        }
    }
}
