package com.otms.sanghi.user.dto;

public record AvailableEmployeeResponse(Long id, String employeeCode, String fullName,
                                        String departmentName, String designation, String email) {}
