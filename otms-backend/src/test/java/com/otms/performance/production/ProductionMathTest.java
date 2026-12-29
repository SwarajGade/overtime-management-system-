package com.otms.performance.production;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import static org.junit.jupiter.api.Assertions.*;
class ProductionMathTest {
    @Test void weightedAndZeroSafe(){
        assertEquals(new BigDecimal("51.072975"),ProductionMath.percent(new BigDecimal("3632.310"),new BigDecimal("7112")));
        assertNull(ProductionMath.percent(BigDecimal.ZERO,BigDecimal.ZERO));
        assertNull(ProductionMath.ratio(BigDecimal.ONE,BigDecimal.ZERO,6));
        assertEquals(new BigDecimal("98669"),ProductionMath.totalCost(new BigDecimal("57666"),new BigDecimal("41003")));
        assertEquals(new BigDecimal("104.650274"),ProductionMath.percent(new BigDecimal("77341"),new BigDecimal("73904.25")));
    }
}
