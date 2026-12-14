package com.otms.overtime.util;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.otms.common.exception.BusinessException;
import java.time.LocalDate;
import java.time.LocalTime;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class OvertimeTimeUtilsTests {

    private static final LocalDate WORK_DATE = LocalDate.of(2026, 12, 31);

    @ParameterizedTest
    @CsvSource({
            "17:30, 17:31, 0, 1",
            "16:00, 00:00, 1, 480",
            "23:15, 01:30, 1, 135"
    })
    void calculatesWholeMinutesAcrossMidnightAndYearEnd(
            LocalTime start, LocalTime end, int daysLater, int minutes) {
        var period = OvertimeTimeUtils.calculate(WORK_DATE, start, end, 480);

        assertEquals(WORK_DATE.atTime(start), period.startAt());
        assertEquals(WORK_DATE.plusDays(daysLater).atTime(end), period.endAt());
        assertEquals(minutes, period.minutes());
    }

    @ParameterizedTest
    @CsvSource({
            "18:00, 18:00",
            "16:00, 00:01",
            "17:30:01, 18:00",
            "17:30, 18:00:00.001"
    })
    void rejectsEqualTimesExcessDurationAndSubMinutePrecision(LocalTime start, LocalTime end) {
        assertThrows(BusinessException.class,
                () -> OvertimeTimeUtils.calculate(WORK_DATE, start, end, 480));
    }
}
