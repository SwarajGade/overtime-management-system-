package com.otms.report.service;

import com.otms.assignment.service.AssignmentAccessService;
import com.otms.common.enums.RoleType;
import com.otms.report.dto.ReportScope;
import com.otms.sanghi.user.entity.User;
import com.otms.sanghi.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReportAccessService {

    private final AssignmentAccessService assignmentAccessService;

    private final UserRepository userRepository;

    public ReportScope getCurrentScope() {

        Long userId =
                assignmentAccessService.getCurrentUserId();

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "User access denied"
                        )
                );

        if (!user.isActive()) {

            throw new AccessDeniedException(
                    "Inactive user"
            );
        }

        return new ReportScope(

                user.getId(),

                user.getRole()
        );
    }

    public void requireExportAccess(ReportScope scope) {

        if (scope.role() != RoleType.ADMIN && scope.role() != RoleType.SUPER_ADMIN
                && scope.role() != RoleType.MANAGEMENT) {

            throw new AccessDeniedException(
                    "Report export access denied"
            );
        }
    }
}
