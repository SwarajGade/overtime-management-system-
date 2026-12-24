package com.otms.employee.attendance.dto;

import java.time.LocalTime;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateEmployeeAttendanceRequest {

    private LocalTime checkInTime;
    private LocalTime checkOutTime;

}
