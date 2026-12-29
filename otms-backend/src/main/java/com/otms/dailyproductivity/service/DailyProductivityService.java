package com.otms.dailyproductivity.service;

import com.otms.common.exception.BusinessException;
import com.otms.dailyproductivity.dto.DailyProductivityResponse;
import com.otms.dailyproductivity.repository.DailyProductivityRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DailyProductivityService {

    private final DailyProductivityRepository repository;

    public List<DailyProductivityResponse> getWorkforceSummary(
            Long departmentId,
            LocalDate fromDate,
            LocalDate toDate) {

        if (departmentId == null || departmentId <= 0) {
            throw new BusinessException("Select a valid cell");
        }

        if (fromDate == null || toDate == null) {
            throw new BusinessException(
                    "From date and to date are required"
            );
        }

        if (fromDate.isAfter(toDate)) {
            throw new BusinessException(
                    "From date cannot be after to date"
            );
        }

        if (toDate.isAfter(
                LocalDate.now(ZoneId.of("Asia/Kolkata")))) {

            throw new BusinessException(
                    "To date cannot be in the future"
            );
        }

        if (ChronoUnit.DAYS.between(fromDate, toDate) > 30) {
            throw new BusinessException(
                    "Date range cannot exceed 31 days"
            );
        }

        return repository.findWorkforceSummary(
                departmentId,
                fromDate,
                toDate
        );
    }
}