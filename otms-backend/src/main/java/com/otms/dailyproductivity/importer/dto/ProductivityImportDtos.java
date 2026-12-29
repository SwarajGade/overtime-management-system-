package com.otms.dailyproductivity.importer.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

public final class ProductivityImportDtos {
    private ProductivityImportDtos() {}

    public record Entry(LocalDate productionDate, long departmentId, String cell,
                        long mainKarigerId, String employeeCode, String fullName,
                        long workTypeId, String workName,
                        BigDecimal quantity, BigDecimal target) {}

    public record Issue(int row, String message) {}

    public record Preview(String batchReference, String fileHash, String fileName,
                          int totalRows, int totalEntries, int issueCount,
                          boolean duplicateFile, List<Entry> entries, List<Issue> issues) {}

    public record Receipt(long id, String batchReference, int totalRows,
                          int totalEntries, boolean alreadyImported) {}

    public record History(long id, String batchReference, String fileName,
                          long importedBy, OffsetDateTime importedAt,
                          int totalRows, int totalEntries) {}
}
