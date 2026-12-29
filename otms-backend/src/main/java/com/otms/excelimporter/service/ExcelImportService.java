package com.otms.excelimporter.service;

import com.otms.common.exception.BusinessException;
import com.otms.excelimporter.dto.ExcelPreviewResponse;
import com.otms.excelimporter.util.ExcelReader;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class ExcelImportService {
    private static final long MAX_FILE_BYTES = 10L * 1024 * 1024;
    private static final int PAGE_SIZE = 100;
    private final ExcelReader reader;

    public ExcelImportService(ExcelReader reader) {
        this.reader = reader;
    }

    public ExcelPreviewResponse preview(MultipartFile file, int sheetIndex,
                                        int headerRow, int page, List<String> requiredColumns) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Select a non-empty Excel file.");
        }
        if (file.getSize() > MAX_FILE_BYTES) {
            throw new BusinessException("Maximum file size is 10 MB.");
        }
        if (sheetIndex < 0 || sheetIndex >= 100 || headerRow < 1 || headerRow > 100
                || page < 0 || page >= (ExcelReader.MAX_ROWS + PAGE_SIZE - 1) / PAGE_SIZE) {
            throw new BusinessException("Invalid sheet, header row or preview page.");
        }
        List<String> required = requiredColumns == null ? List.of() : requiredColumns;
        if (required.size() > ExcelReader.MAX_COLUMNS ||
                required.stream().anyMatch(column -> column == null || column.isBlank() || column.length() > 256)) {
            throw new BusinessException("Invalid required columns.");
        }

        ExcelReader.SheetData sheet;
        try {
            sheet = reader.read(file.getBytes(), sheetIndex, headerRow);
        } catch (IOException ex) {
            throw new BusinessException("Unable to read the uploaded file.");
        }

        Map<String, Integer> counts = new LinkedHashMap<>();
        for (String header : sheet.headers()) {
            String key = normalize(header);
            if (!key.isEmpty()) counts.merge(key, 1, Integer::sum);
        }
        List<String> missing = required.stream().distinct()
                .filter(column -> !counts.containsKey(normalize(column))).toList();
        List<String> duplicates = new ArrayList<>();
        counts.forEach((column, count) -> {
            if (count > 1) duplicates.add(column);
        });

        int total = sheet.rows().size();
        int start = page * PAGE_SIZE;
        if ((total == 0 && page != 0) || (total > 0 && start >= total)) {
            throw new BusinessException("The selected preview page does not exist.");
        }
        int end = Math.min(total, start + PAGE_SIZE);
        List<List<String>> preview = sheet.rows().subList(start, end);
        return new ExcelPreviewResponse(sheet.sheetNames(), sheet.sheetIndex(),
                sheet.sheetNames().get(sheet.sheetIndex()), headerRow, sheet.headers(),
                total, page, PAGE_SIZE, preview, missing, duplicates);
    }

    private static String normalize(String value) {
        return value.replace('\u00a0', ' ').strip().replaceAll("\\s+", " ")
                .toLowerCase(Locale.ROOT);
    }
}
