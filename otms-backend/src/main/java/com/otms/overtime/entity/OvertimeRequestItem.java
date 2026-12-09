package com.otms.overtime.entity;

import com.otms.common.entity.BaseEntity;
import com.otms.employee.entity.Employee;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "ot_request_items")
public class OvertimeRequestItem extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ot_request_id", nullable = false)
    private OvertimeRequest overtimeRequest;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Column(
            name = "employee_code",
            nullable = false,
            length = 50
    )
    private String employeeCode;

    @Column(
            name = "employee_name",
            nullable = false,
            length = 150
    )
    private String employeeName;

    @Column(name = "ot_start_at", nullable = false)
    private LocalDateTime otStartAt;

    @Column(name = "ot_end_at", nullable = false)
    private LocalDateTime otEndAt;

    @Column(name = "ot_minutes", nullable = false)
    private int otMinutes;

    @Column(nullable = false, length = 500)
    private String reason;
}