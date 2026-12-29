package com.otms.excelimporter.dto;

import java.util.List;

public record ExcelPreviewResponse(
        List<String> sheetNames,
        int sheetIndex,
        String sheetName,
        int headerRow,
        List<String> headers,
        int totalRows,
        int page,
        int pageSize,
        List<List<String>> rows,
        List<String> missingColumns,
        List<String> duplicateColumns
) {
}
