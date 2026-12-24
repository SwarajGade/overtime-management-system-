package com.otms.outpass.mapper;

import com.otms.outpass.dto.OutpassTypeResponse;
import com.otms.outpass.entity.OutpassType;

import org.springframework.stereotype.Component;

@Component
public class OutpassTypeMapper {

    public OutpassTypeResponse toResponse(
            OutpassType outpassType) {

        return new OutpassTypeResponse(
                outpassType.getId(),
                outpassType.getCode(),
                outpassType.getName(),
                outpassType.getDescription(),
                outpassType.getColorCode(),
                outpassType.getMovementType(),
                outpassType.getDefaultDurationMinutes(),
                outpassType.getMaxDurationMinutes(),
                outpassType.isApprovalRequired(),
                outpassType.isVerificationRequired(),
                outpassType.isReturnRequired(),
                outpassType.isReasonRequired(),
                outpassType.isActive(),
                outpassType.getCreatedAt(),
                outpassType.getUpdatedAt(),
                outpassType.getVersion(),
                outpassType.getNumberPrefix());
    }
}