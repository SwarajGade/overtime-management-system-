package com.otms.outpass.service;

import java.time.Year;
import java.time.ZoneId;
import java.util.Locale;
import java.util.Objects;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import com.otms.outpass.enums.OutpassNumberPrefix;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OutpassNumberGenerator {

    private static final ZoneId ZONE_ID =
            ZoneId.of("Asia/Kolkata");

    private static final String NUMBER_FORMAT =
            "%s-%d-%06d";

    private final JdbcTemplate jdbcTemplate;

    /**
     * Generates a unique outpass number based on the
     * configured prefix.
     *
     * OP - General employee outpasses.
     * GP - Gold and stones outpasses.
     *
     * Each prefix maintains an independent sequence.
     */
    public String generate(OutpassNumberPrefix prefix) {

        Objects.requireNonNull(
                prefix,
                "Outpass number prefix must not be null"
        );

        long sequence = getNextSequence(prefix);

        int year = Year.now(ZONE_ID).getValue();

        return String.format(
                Locale.ROOT,
                NUMBER_FORMAT,
                prefix.name(),
                year,
                sequence
        );
    }

    /**
     * Retrieves the next sequence value associated
     * with the selected outpass prefix.
     */
    private long getNextSequence(
            OutpassNumberPrefix prefix) {

        Long sequence = jdbcTemplate.queryForObject(
                "SELECT nextval(CAST(? AS regclass))",
                Long.class,
                prefix.getSequenceName()
        );

        if (sequence == null) {
            throw new IllegalStateException(
                    "Unable to generate outpass number for prefix: "
                            + prefix.name()
            );
        }

        return sequence;
    }
}