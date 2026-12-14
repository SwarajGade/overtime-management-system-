package com.otms.employee.dto;

public record EmployeeFilterOption(Long id, String employeeCode, String fullName,
        boolean mainKariger, Long mainKarigerId) {}
