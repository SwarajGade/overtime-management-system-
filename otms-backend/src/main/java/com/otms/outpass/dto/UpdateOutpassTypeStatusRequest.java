package com.otms.outpass.dto;

import jakarta.validation.constraints.NotNull;

public record UpdateOutpassTypeStatusRequest(
                @NotNull Long version,
                @NotNull Boolean active) {
}
