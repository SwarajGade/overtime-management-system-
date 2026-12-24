package com.otms.outpass.service;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;

import com.otms.outpass.dto.*;
import com.otms.outpass.entity.OutpassType;
import com.otms.outpass.mapper.OutpassTypeMapper;
import com.otms.outpass.repository.OutpassTypeRepository;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OutpassTypeService {

        private final OutpassTypeRepository outpassTypeRepository;

        private final OutpassTypeMapper outpassTypeMapper;
        private final AuthorizationService authorization;

        @Transactional
        public OutpassTypeResponse createOutpassType(
                        CreateOutpassTypeRequest request) {
                authorization.requirePermission(PermissionCodes.OUTPASS_PASS_TYPE_CREATE);

                String code = request.code()
                                .trim()
                                .toUpperCase(Locale.ROOT);

                String name = request.name().trim();

                if (outpassTypeRepository.existsByCode(code)) {

                        throw new ConflictException(
                                        "Outpass type code already exists");
                }

                if (outpassTypeRepository
                                .existsByNameIgnoreCase(name)) {

                        throw new ConflictException(
                                        "Outpass type name already exists");
                }

                validateDuration(
                                request.defaultDurationMinutes(),
                                request.maxDurationMinutes());

                OutpassType outpassType = new OutpassType();

                outpassType.setCode(code);

                outpassType.setName(name);

                outpassType.setDescription(
                                normalizeDescription(request.description()));

                outpassType.setColorCode(
                                normalizeColor(request.colorCode()));

                outpassType.setMovementType(
                                request.movementType());

                outpassType.setDefaultDurationMinutes(
                                request.defaultDurationMinutes());

                outpassType.setMaxDurationMinutes(
                                request.maxDurationMinutes());

                outpassType.setApprovalRequired(
                                request.approvalRequired());

                outpassType.setVerificationRequired(
                                request.verificationRequired());

                outpassType.setReturnRequired(
                                request.returnRequired());

                outpassType.setReasonRequired(
                                request.reasonRequired());

                outpassType.setActive(true);

                OutpassType savedOutpassType = outpassTypeRepository.saveAndFlush(
                                outpassType);

                return outpassTypeMapper.toResponse(
                                savedOutpassType);
        }

        public Page<OutpassTypeResponse> getAllOutpassTypes(
                        Boolean active,
                        Pageable pageable) {
                authorization.requirePermission(PermissionCodes.OUTPASS_PASS_TYPE_VIEW);

                Page<OutpassType> outpassTypes;

                if (active == null) {

                        outpassTypes = outpassTypeRepository.findAll(pageable);

                } else {

                        outpassTypes = outpassTypeRepository.findByActive(
                                        active,
                                        pageable);
                }

                return outpassTypes.map(
                                outpassTypeMapper::toResponse);
        }

        public List<OutpassTypeResponse> getActiveOutpassTypes() {
                authorization.requireAnyPermission(PermissionCodes.OUTPASS_PASS_TYPE_VIEW,
                                PermissionCodes.OUTPASS_REQUEST_CREATE);

                return outpassTypeRepository
                                .findAllByActiveTrueOrderByNameAsc()
                                .stream()
                                .map(outpassTypeMapper::toResponse)
                                .toList();
        }

        public OutpassTypeResponse getOutpassTypeById(
                        Long id) {
                authorization.requirePermission(PermissionCodes.OUTPASS_PASS_TYPE_VIEW);

                return outpassTypeMapper.toResponse(
                                findOutpassType(id));
        }

        @Transactional
        public OutpassTypeResponse updateOutpassType(
                        Long id,
                        UpdateOutpassTypeRequest request) {
                authorization.requirePermission(PermissionCodes.OUTPASS_PASS_TYPE_UPDATE);

                OutpassType outpassType = findOutpassType(id);
                requireCurrentVersion(outpassType, request.version());

                String name = request.name().trim();

                if (outpassTypeRepository
                                .existsByNameIgnoreCaseAndIdNot(name, id)) {

                        throw new ConflictException(
                                        "Outpass type name already exists");
                }

                validateDuration(
                                request.defaultDurationMinutes(),
                                request.maxDurationMinutes());

                outpassType.setName(name);

                outpassType.setDescription(
                                normalizeDescription(request.description()));

                outpassType.setColorCode(
                                normalizeColor(request.colorCode()));

                outpassType.setMovementType(
                                request.movementType());

                outpassType.setDefaultDurationMinutes(
                                request.defaultDurationMinutes());

                outpassType.setMaxDurationMinutes(
                                request.maxDurationMinutes());

                outpassType.setApprovalRequired(
                                request.approvalRequired());

                outpassType.setVerificationRequired(
                                request.verificationRequired());

                outpassType.setReturnRequired(
                                request.returnRequired());

                outpassType.setReasonRequired(
                                request.reasonRequired());

                return outpassTypeMapper.toResponse(
                                outpassTypeRepository.saveAndFlush(
                                                outpassType));
        }

        @Transactional
        public OutpassTypeResponse updateOutpassTypeStatus(
                        Long id,
                        UpdateOutpassTypeStatusRequest request) {
                authorization.requirePermission(PermissionCodes.OUTPASS_PASS_TYPE_STATUS_UPDATE);

                OutpassType outpassType = findOutpassType(id);
                requireCurrentVersion(outpassType, request.version());

                outpassType.setActive(request.active());

                return outpassTypeMapper.toResponse(
                                outpassTypeRepository.saveAndFlush(
                                                outpassType));
        }

        private void requireCurrentVersion(OutpassType type, Long expectedVersion) {
                if (!type.getVersion().equals(expectedVersion)) {
                        throw new ConflictException("Pass type changed since it was opened. Refresh and try again.");
                }
        }

        private OutpassType findOutpassType(Long id) {

                return outpassTypeRepository.findById(id)
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Outpass type not found with ID: " + id));
        }

        private void validateDuration(
                        Integer defaultDuration,
                        Integer maxDuration) {

                if (defaultDuration != null
                                && defaultDuration <= 0) {

                        throw new BusinessException(
                                        "Default duration must be greater than zero");
                }

                if (maxDuration != null
                                && maxDuration <= 0) {

                        throw new BusinessException(
                                        "Maximum duration must be greater than zero");
                }

                if (defaultDuration != null
                                && maxDuration != null
                                && defaultDuration > maxDuration) {

                        throw new BusinessException(
                                        "Default duration cannot exceed maximum duration");
                }
        }

        private String normalizeDescription(
                        String description) {

                if (description == null
                                || description.isBlank()) {

                        return null;
                }

                return description.trim();
        }

        private String normalizeColor(String colorCode) {

                return colorCode.trim()
                                .toUpperCase(Locale.ROOT);
        }
}
