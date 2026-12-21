package com.otms.report.dto;

public record ReportScope(

        Long userId,

        boolean global,
        boolean departmentAccess

) {}
