package com.otms.outpass.service;

import java.time.Year;
import java.time.ZoneId;
import java.util.Locale;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OutpassNumberGenerator {

    private static final String PREFIX = "OP";

    private static final ZoneId ZONE_ID =
            ZoneId.of("Asia/Kolkata");

    private final JdbcTemplate jdbcTemplate;

    /**
     * Generates a unique, human-readable outpass number.
     *
     * Example: OP-2026-000001
     */
    public String generate() {

        Long sequence = jdbcTemplate.queryForObject(
                "SELECT nextval('outpass_number_seq')",
                Long.class
        );

        int year = Year.now(ZONE_ID).getValue();

        return String.format(
                Locale.ROOT,
                "%s-%d-%06d",
                PREFIX,
                year,
                sequence
        );
    }
}