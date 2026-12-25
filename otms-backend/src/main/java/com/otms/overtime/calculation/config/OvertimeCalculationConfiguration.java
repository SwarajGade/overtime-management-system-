package com.otms.overtime.calculation.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Configuration for background overtime calculations.
 *
 * Registers overtime calculation properties and enables
 * scheduled job processing and interrupted-job recovery.
 */
@Configuration
@EnableScheduling
@EnableConfigurationProperties(OvertimeCalculationProperties.class)
public class OvertimeCalculationConfiguration {

}