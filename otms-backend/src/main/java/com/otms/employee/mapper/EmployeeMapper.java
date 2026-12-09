package com.otms.employee.mapper;

import com.otms.employee.dto.EmployeeResponse;
import com.otms.employee.entity.Employee;

import org.springframework.stereotype.Component;

@Component
public class EmployeeMapper {

    public EmployeeResponse toResponse(Employee employee) {

        var department = employee.getDepartment();

        return new EmployeeResponse(

                employee.getId(),

                employee.getEmployeeCode(),

                employee.getFullName(),

                department.getId(),

                department.getCode(),

                department.getName(),

                employee.getDesignation(),

                employee.getJoiningDate(),

                employee.getPhoneNumber(),

                employee.getEmail(),

                employee.isActive(),

                employee.getCreatedAt(),

                employee.getUpdatedAt()
        );
    }
}