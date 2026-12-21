package com.otms;

import com.otms.common.exception.BusinessException;
import com.otms.overtime.service.OvertimeBackdatePolicy;
import com.otms.sanghi.security.AuthorizationService;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

import static org.junit.jupiter.api.Assertions.*;

class OvertimeBackdatePolicyTests {
    @Test
    void factoryMidnightBoundaryUsesKolkataDateAndPreservesFutureDates() {
        Clock factoryClock = Clock.fixed(Instant.parse("2026-12-20T19:00:00Z"), ZoneId.of("Asia/Kolkata"));
        OvertimeBackdatePolicy policy = new OvertimeBackdatePolicy(factoryClock, new AuthorizationService(), 1, 30);
        assertEquals(LocalDate.parse("2026-12-21"), policy.limits().today());
        assertDoesNotThrow(() -> policy.validate(LocalDate.parse("2026-12-20")));
        assertThrows(BusinessException.class, () -> policy.validate(LocalDate.parse("2026-12-19")));
        assertDoesNotThrow(() -> policy.validate(LocalDate.parse("2026-12-22")));
    }

    @Test
    void invalidLimitsFailAtConstruction() {
        Clock clock = Clock.system(ZoneId.of("Asia/Kolkata"));
        AuthorizationService authorization = new AuthorizationService();
        assertThrows(IllegalArgumentException.class, () -> new OvertimeBackdatePolicy(clock, authorization, -1, 30));
        assertThrows(IllegalArgumentException.class, () -> new OvertimeBackdatePolicy(clock, authorization, 31, 30));
    }
}
