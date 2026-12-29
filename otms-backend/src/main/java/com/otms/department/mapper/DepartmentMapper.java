package com.otms.department.mapper;

import com.otms.department.dto.DepartmentResponse;
import com.otms.department.entity.Department;

import org.springframework.stereotype.Component;

@Component
public class DepartmentMapper {

    public DepartmentResponse toResponse(
            Department department) {

        return new DepartmentResponse(

                department.getId(),

                department.getCode(),

                department.getName(),

                department.getDescription(),

                department.isActive(),

                department.getCreatedAt(),

                department.getUpdatedAt(),
                department.isCell());
    }
}