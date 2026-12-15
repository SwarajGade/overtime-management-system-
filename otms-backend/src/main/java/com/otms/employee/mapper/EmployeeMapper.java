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
        var shift = employee.getShift();
        var mainKariger = employee.getMainKarigerEmployee();

        return new EmployeeResponse(

                employee.getId(),

                employee.getEmployeeCode(),

                employee.getFullName(),

                department != null
                        ? department.getId() : null,

                department != null
                        ? department.getCode() : null,

                department != null
                        ? department.getName() : "Unassigned",

                employee.getDesignation(),

                employee.getJoiningDate(),

                shift.getId(),

                shift.getName(),

                shift.getStartTime(),

                shift.getEndTime(),

                employee.getOvertimeGraceMinutes(),

                includeSalary
                        ? employee.getMonthlySalaryInr() : null,

                employee.isMainKariger(),

                mainKariger != null
                        ? mainKariger.getId() : null,

                mainKariger != null
                        ? mainKariger.getFullName() : null,

                employee.getPhoneNumber(),

                employee.getEmail(),

                employee.isActive(),

                employee.getCreatedAt(),

                employee.getUpdatedAt()
        );
    }
}