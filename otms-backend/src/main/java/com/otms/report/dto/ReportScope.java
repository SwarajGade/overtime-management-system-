package com.otms.report.dto;

import com.otms.common.enums.RoleType;

public record ReportScope(

        Long userId,

        RoleType role

) {}