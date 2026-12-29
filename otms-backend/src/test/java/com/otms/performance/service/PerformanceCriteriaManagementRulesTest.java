package com.otms.performance.service;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.performance.dto.PerformanceCriteriaManagementDtos.Criterion;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;

import static com.otms.performance.service.PerformanceCriteriaManagementRules.*;
import static org.junit.jupiter.api.Assertions.*;

class PerformanceCriteriaManagementRulesTest {
    private static BigDecimal bd(String s) { return new BigDecimal(s); }
    private static Criterion criterion(boolean used) {
        return new Criterion(1L, "QUALITY", "Quality", "Quality output", "%", bd("95"), bd("20"),
                "MANUAL", true, 10, 2L, used, 1L, 1L, Instant.EPOCH, Instant.EPOCH);
    }

    @Test void normalizesAndValidatesCode() {
        assertEquals("QUALITY_1", code(" quality_1 "));
        assertThrows(BusinessException.class, () -> code(null));
        assertThrows(BusinessException.class, () -> code("BAD CODE"));
        assertThrows(BusinessException.class, () -> code("A".repeat(101)));
    }

    @Test void validatesFieldsAndNumericPrecision() {
        var f = fields(" Quality ", "", " % ", bd("95"), bd("20"), 10);
        assertEquals("Quality", f.name());
        assertNull(f.description());
        assertEquals("%", f.unit());
        assertEquals(bd("20.00"), f.maximumMarks());
        assertEquals(bd("95.00"), f.defaultNorm());
        for (String amount : new String[]{"0","-1","20.001","100000000"}) {
            assertThrows(BusinessException.class, () -> fields("Quality", null, null, null, bd(amount), 1));
        }
        assertThrows(BusinessException.class, () -> fields(" ", null, null, null, bd("20"), 1));
        assertThrows(BusinessException.class, () -> fields("Quality", null, null, bd("-1"), bd("20"), 1));
        assertThrows(BusinessException.class, () -> fields("Quality", null, "x".repeat(51), null, bd("20"), 1));
        assertThrows(BusinessException.class, () -> fields("Quality", null, null, null, bd("20"), -1));
        assertThrows(BusinessException.class, () -> active(null));
    }

    @Test void protectsReferencedLabelsButAllowsNewNumericDefaults() {
        var changed = fields("Quality", "Quality output", "%", bd("96"), bd("25"), 20);
        assertDoesNotThrow(() -> protectUsedLabels(criterion(true), changed));
        var renamed = fields("New name", "Quality output", "%", bd("96"), bd("25"), 20);
        assertThrows(ConflictException.class, () -> protectUsedLabels(criterion(true), renamed));
        assertDoesNotThrow(() -> protectUsedLabels(criterion(false), renamed));
        var units = fields("Quality", "Quality output", "pieces", bd("96"), bd("25"), 20);
        assertThrows(ConflictException.class, () -> protectUsedLabels(criterion(true), units));
        var description = fields("Quality", "Changed meaning", "%", bd("96"), bd("25"), 20);
        assertThrows(ConflictException.class, () -> protectUsedLabels(criterion(true), description));
    }

    @Test void checksRevisionAndActiveCapacity() {
        assertDoesNotThrow(() -> requireRevision(2, 2L));
        assertThrows(BusinessException.class, () -> requireRevision(2, null));
        assertThrows(ConflictException.class, () -> requireRevision(2, 1L));
        assertThrows(ConflictException.class, () -> requireRevision(Long.MAX_VALUE, Long.MAX_VALUE));
        assertDoesNotThrow(() -> validateActiveCapacity(200, bd("99999999.99"), 0));
        assertThrows(BusinessException.class, () -> validateActiveCapacity(201, bd("100"), 0));
        assertThrows(BusinessException.class, () -> validateActiveCapacity(200, bd("100000000"), 0));
        assertThrows(BusinessException.class, () -> validateActiveCapacity(1, bd("0"), 1));
    }
}
