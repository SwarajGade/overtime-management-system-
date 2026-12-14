package com.otms.employee.dto;

import java.util.List;

public record EmployeeImportResult(int created, int skipped, List<String> warnings) {}
