package com.otms.dailyproductivity.importer.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public record ManualProductionRequest(
        @NotNull @Positive Long departmentId,
        @NotNull LocalDate productionDate,
        @NotEmpty @Size(max=500) List<@NotNull @Valid Row> rows
) {
    public record Row(
            @NotNull @Positive Long mainKarigerId,
            @NotEmpty @Size(max=96) Map<@NotNull @Positive Long, @NotBlank @Size(max=32) String> quantities
    ) {}
}
