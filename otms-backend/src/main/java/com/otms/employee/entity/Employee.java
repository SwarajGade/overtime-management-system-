package com.otms.employee.entity;

import com.otms.common.entity.BaseEntity;
import com.otms.department.entity.Department;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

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
            updatable = false,
            length = 30
    )
    private String employeeCode;

    @Column(
            name = "full_name",
            nullable = false,
            length = 150
    )
    private String fullName;

    @ManyToOne(
            fetch = FetchType.LAZY,
            optional = false
    )
    @JoinColumn(
            name = "department_id",
            nullable = false
    )
    private Department department;

    @Column(
            name = "designation",
            nullable = false,
            length = 100
    )
    private String designation;

    @Column(
            name = "joining_date",
            nullable = false
    )
    private LocalDate joiningDate;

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