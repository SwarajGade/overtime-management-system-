package com.otms.overtime.util;

import com.otms.common.exception.BusinessException;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public final class OvertimeTimeUtils {

    private OvertimeTimeUtils() {
    }

    public record OvertimePeriod(

            LocalDateTime startAt,

            LocalDateTime endAt,

            int minutes

    ) {}

    public static OvertimePeriod calculate(

            LocalDate workDate,

            LocalTime startTime,

            LocalTime endTime,

            int maxMinutes) {

        if (workDate == null
                || startTime == null
                || endTime == null) {

            throw new BusinessException(
                    "Overtime date and timings are required"
            );
        }

        if (startTime.equals(endTime)) {

            throw new BusinessException(
                    "OT start and end times cannot be equal"
            );
        }

        if (startTime.getSecond() != 0
                || endTime.getSecond() != 0
                || startTime.getNano() != 0
                || endTime.getNano() != 0) {

            throw new BusinessException(
                    "Overtime timings must use minute precision"
            );
        }

        LocalDateTime startAt =
                workDate.atTime(startTime);

        LocalDateTime endAt =
                workDate.atTime(endTime);

        if (endTime.isBefore(startTime)) {

            endAt = endAt.plusDays(1);
        }

        int minutes = Math.toIntExact(
                Duration.between(startAt, endAt)
                        .toMinutes()
        );

        if (minutes <= 0) {

            throw new BusinessException(
                    "Invalid overtime duration"
            );
        }

        if (minutes > maxMinutes) {

            throw new BusinessException(
                    "Overtime cannot exceed "
                            + maxMinutes
                            + " minutes"
            );
        }

        return new OvertimePeriod(
                startAt,
                endAt,
                minutes
        );
    }
}