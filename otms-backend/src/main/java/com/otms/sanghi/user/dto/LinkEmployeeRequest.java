package com.otms.sanghi.user.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record LinkEmployeeRequest(@NotNull @Positive Long employeeId) {}
