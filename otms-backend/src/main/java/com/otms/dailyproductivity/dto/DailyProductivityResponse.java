package com.otms.dailyproductivity.dto;

public record DailyProductivityResponse(

        Long mainKarigerId,

        String employeeCode,

        String fullName,

        Long departmentId,

        String departmentName,

        String workType,

        Long subKarigerCount,

        Long karigerCount,

        Long mainKarigerPresentDays,

        Long subKarigerPresentDays,

        Long presentDays

) {}