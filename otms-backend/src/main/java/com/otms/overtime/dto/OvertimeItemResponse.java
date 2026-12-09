package com.otms.overtime.dto;

import java.time.LocalDateTime;

public record OvertimeItemResponse(

        Long id,

        Long employeeId,

        String employeeCode,

        String employeeName,

        LocalDateTime otStartAt,

        LocalDateTime otEndAt,

        int otMinutes,

        String reason

) {}