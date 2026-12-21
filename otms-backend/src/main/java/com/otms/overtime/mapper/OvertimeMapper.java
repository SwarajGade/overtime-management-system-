package com.otms.overtime.mapper;

import com.otms.overtime.dto.*;
import com.otms.overtime.entity.*;

import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class OvertimeMapper {

    public OvertimeItemResponse toItemResponse(
            OvertimeRequestItem item) {

        return new OvertimeItemResponse(

                item.getId(),

                item.getEmployee().getId(),

                item.getEmployeeCode(),

                item.getEmployeeName(),

                item.getOtStartAt(),

                item.getOtEndAt(),

                item.getOtMinutes(),

                item.getReason()
        );
    }

    public OvertimeResponse toResponse(
            OvertimeRequest request) {

        List<OvertimeItemResponse> items =
                request.getItems()
                        .stream()
                        .map(this::toItemResponse)
                        .toList();

        int totalMinutes = items.stream()
                .mapToInt(
                        OvertimeItemResponse::otMinutes
                )
                .sum();

        return new OvertimeResponse(

                request.getId(),

                request.getSupervisor().getId(),

                request.getSupervisor().getFullName(),

                request.getDepartment().getId(),

                request.getDepartment().getName(),

                request.getWorkDate(),
                request.getBackdateReason(),

                request.getStatus(),

                items.size(),

                totalMinutes,

                items,

                request.getSubmittedAt(),

                request.getCreatedAt(),

                request.getUpdatedAt()
        );
    }
}
