package com.otms.outpass.dto;

import jakarta.validation.constraints.NotNull;

public record UpdateOutpassTypeStatusRequest(

        @NotNull
        Boolean active,

        @NotNull Long version

) {
}
