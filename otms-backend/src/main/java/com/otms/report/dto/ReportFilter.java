package com.otms.report.dto;

import java.time.LocalDate;

public record ReportFilter(

        LocalDate fromDate,

        LocalDate toDate,

        Long departmentId,

        Long employeeId

) {}