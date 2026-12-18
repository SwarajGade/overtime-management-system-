package com.otms.employee.mapper;

import com.otms.employee.dto.EmployeeResponse;
import com.otms.employee.entity.Employee;

import org.springframework.stereotype.Component;

@Component
public class EmployeeMapper {

    public EmployeeResponse toResponse(Employee employee) {
        return map(employee, false);
    }

    public EmployeeResponse toResponseWithSalary(Employee employee) {
        return map(employee, true);
    }

    private EmployeeResponse map(Employee employee, boolean includeSalary) {

        var department = employee.getDepartment();

        return new EmployeeResponse(

                employee.getId(),

                employee.getEmployeeCode(),

                employee.getFullName(),

                department.getId(),

                department.getCode(),

                department.getName(),

                employee.getDesignation(),
                employee.getWorkType(),

                employee.getJoiningDate(),

                employee.getShift().getId(),
                employee.getShift().getName(),
                employee.getShift().getStartTime(),
                employee.getShift().getEndTime(),
                employee.getOvertimeGraceMinutes(),
                includeSalary ? employee.getMonthlySalaryInr() : null,
                employee.isMainKariger(),
                employee.getMainKarigerEmployee() == null ? null : employee.getMainKarigerEmployee().getId(),
                employee.getMainKarigerEmployee() == null ? null : employee.getMainKarigerEmployee().getFullName(),

                employee.getPhoneNumber(),

                employee.getEmail(),

                employee.isActive(),

                employee.getCreatedAt(),

                employee.getUpdatedAt()
        );
    }
}
