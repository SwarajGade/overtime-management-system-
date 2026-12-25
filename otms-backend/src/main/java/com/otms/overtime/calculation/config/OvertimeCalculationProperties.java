package com.otms.overtime.calculation.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Validated
@ConfigurationProperties(prefix = "otms.overtime.calculation")
public class OvertimeCalculationProperties {

    private boolean enabled = true;

    @Min(1)
    @Max(100)
    private int batchSize = 20;

    @Min(1000)
    private long processingIntervalMs = 10_000;

    @Min(0)
    private long processingInitialDelayMs = 15_000;

    @Min(1000)
    private long recoveryIntervalMs = 60_000;

    @Min(0)
    private long recoveryInitialDelayMs = 5_000;

    @Min(60)
    private int processingTimeoutSeconds = 600;
}