package com.otms.dailyproductivity.worktype.dto;

import java.math.BigDecimal;

public record ProductivityWorkTypeResponse(

        Long id,

        String name,

        BigDecimal target,

        boolean active,

        Long version

) {}