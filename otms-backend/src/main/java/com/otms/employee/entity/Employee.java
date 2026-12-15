package com.otms.employee.entity;

import com.otms.common.entity.BaseEntity;
import com.otms.department.entity.Department;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "employees")
public class Employee extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(
            name = "employee_code",
            nullable = false,
            unique = true,
            length = 30
    )
    private String employeeCode;

    @Column(
            name = "full_name",
            nullable = false,
            length = 150
    )
    private String fullName;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")
    private Department department;

    @Column(
            name = "designation",
            length = 100
    )
    private String designation;

    @Column(name = "joining_date")
    private LocalDate joiningDate;

    @ManyToOne(
            fetch = FetchType.LAZY,
            optional = false
    )
    @JoinColumn(
            name = "shift_id",
            nullable = false
    )
    private Shift shift;

    @Column(
            name = "overtime_grace_minutes",
            nullable = false
    )
    private int overtimeGraceMinutes = 60;

    @Column(
            name = "monthly_salary_inr",
            precision = 12,
            scale = 2
    )
    private BigDecimal monthlySalaryInr;

    @Column(
            name = "is_main_kariger",
            nullable = false
    )
    private boolean mainKariger;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "main_kariger_id")
    private Employee mainKarigerEmployee;

    @Column(
            name = "phone_number",
            length = 20
    )
    private String phoneNumber;

    @Column(
            name = "email",
            length = 150
    )
    private String email;

    @Column(
            name = "profile_completed",
            nullable = false
    )
    private boolean profileCompleted = false;

    @Column(
            name = "active",
            nullable = false
    )
    private boolean active = true;

    @Version
    @Column(
            name = "version",
            nullable = false
    )
    private Long version;
}