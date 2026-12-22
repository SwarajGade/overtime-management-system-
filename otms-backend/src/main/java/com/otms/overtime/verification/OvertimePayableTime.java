package com.otms.overtime.verification;

import java.time.Duration;
import java.time.LocalDateTime;

final class OvertimePayableTime {

    private OvertimePayableTime() {}

    static int calculate(
            LocalDateTime shiftEndAt,
            int graceMinutes,
            LocalDateTime plannedStartAt,
            LocalDateTime plannedEndAt,
            LocalDateTime loginAt,
            LocalDateTime logoutAt) {

        if (!logoutAt.isAfter(shiftEndAt.plusMinutes(graceMinutes))) {
            return 0;
        }

        LocalDateTime start = later(shiftEndAt, later(plannedStartAt, loginAt));
        // LocalDateTime end = plannedEndAt.isBefore(logoutAt) ? plannedEndAt : logoutAt;

        return Math.toIntExact(Math.max(0, Duration.between(start, logoutAt).toMinutes()));
    }

    private static LocalDateTime later(LocalDateTime first, LocalDateTime second) {
        return first.isAfter(second) ? first : second;
    }
}