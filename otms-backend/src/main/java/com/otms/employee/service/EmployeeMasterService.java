package com.otms.employee.service;

import com.otms.common.exception.BusinessException;
import com.otms.employee.entity.Employee;
import com.otms.employee.repository.EmployeeRepository;
import com.otms.employee.repository.ShiftRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class EmployeeMasterService {

    private final EmployeeRepository employeeRepository;
    private final ShiftRepository shiftRepository;

    @Transactional(propagation = Propagation.MANDATORY)
    public Employee createEmployeeForUser(
            String fullName,
            String email) {

        Employee employee = new Employee();

        employee.setEmployeeCode(
                generateTemporaryEmployeeCode()
        );

        employee.setFullName(fullName.trim());

        employee.setEmail(email);

        employee.setShift(
                shiftRepository.findByCode("GENERAL")
                        .orElseThrow(() ->
                                new BusinessException(
                                        "General shift is missing"
                                )
                        )
        );

        employee.setOvertimeGraceMinutes(60);
        employee.setMainKariger(false);
        employee.setActive(true);
        employee.setProfileCompleted(false);

        return employeeRepository.saveAndFlush(employee);
    }

    private String generateTemporaryEmployeeCode() {

        return "TMP-" + UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 24)
                .toUpperCase(java.util.Locale.ROOT);
    }
}