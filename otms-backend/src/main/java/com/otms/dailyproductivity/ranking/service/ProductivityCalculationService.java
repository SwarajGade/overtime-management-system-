package com.otms.dailyproductivity.ranking.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

import org.springframework.stereotype.Service;

@Service
public class ProductivityCalculationService {

    public BigDecimal calculateWorkTypePercentage(
            BigDecimal actual,
            BigDecimal target) {

        if (target == null || target.signum() <= 0) {
            throw new IllegalArgumentException(
                    "Target must be greater than zero"
            );
        }

        return actual.multiply(BigDecimal.valueOf(100))
                .divide(target, 2, RoundingMode.HALF_UP);
    }

    public BigDecimal calculateTotalProductivity(
            List<WorkTypeProduction> productions) {

        return productions.stream()
                .map(p -> calculateWorkTypePercentage(
                        p.actual(),
                        p.target()
                ))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public record WorkTypeProduction(
            BigDecimal actual,
            BigDecimal target
    ) {}
}