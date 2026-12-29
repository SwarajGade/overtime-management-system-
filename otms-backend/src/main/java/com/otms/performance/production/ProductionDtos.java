package com.otms.performance.production;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class ProductionDtos {
    private ProductionDtos() {}
    public record PeriodInput(Long departmentId, LocalDate periodStart, Long ownerEmployeeId,
                              String unit, String comparisonKey, BigDecimal defaultDayTarget,
                              BigDecimal standardDays, Integer minutesPerDay) {}
    public record PurityInput(String code, String name) {}
    public record MemberInput(Long employeeId, BigDecimal salary, BigDecimal dayTarget,
                              BigDecimal workingDays, BigDecimal otDays, BigDecimal paidDays,
                              BigDecimal availableTarget, BigDecimal paidSalary) {}
    public record EntryInput(Long groupEmployeeId, Long purityId, BigDecimal production,
                             BigDecimal actualLoss, BigDecimal allowedWastage, BigDecimal wastageCost) {}
    public record GradeInput(BigDecimal minimumPercentage, String grade) {}
    public record CashInput(Long groupEmployeeId, BigDecimal cash) {}
    public record MemberBatch(Long expectedRevision, List<MemberInput> rows) {}
    public record EntryBatch(Long expectedRevision, List<EntryInput> rows) {}
    public record GradeBatch(Long expectedRevision, List<GradeInput> rows) {}
    public record CashBatch(Long expectedRevision, List<CashInput> rows) {}
    public record Revision(Long expectedRevision) {}
}
