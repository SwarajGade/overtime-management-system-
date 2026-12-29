package com.otms.performance.production;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class ProductionMath {
    private ProductionMath() {}
    public static BigDecimal ratio(BigDecimal numerator, BigDecimal denominator, int scale) {
        if (denominator.signum() == 0) return null;
        return numerator.divide(denominator, scale, RoundingMode.HALF_UP);
    }
    public static BigDecimal percent(BigDecimal production, BigDecimal target) {
        return ratio(production.multiply(BigDecimal.valueOf(100)), target, 6);
    }
    public static BigDecimal totalCost(BigDecimal salary, BigDecimal wastageCost) {
        return salary.add(wastageCost);
    }
}
