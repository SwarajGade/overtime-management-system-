package com.otms.dailyproductivity.worktype.service;

import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.dailyproductivity.worktype.dto.CreateProductivityWorkTypeRequest;
import com.otms.dailyproductivity.worktype.dto.ProductivityWorkTypeResponse;
import com.otms.dailyproductivity.worktype.dto.UpdateProductivityWorkTypeRequest;
import com.otms.dailyproductivity.worktype.entity.ProductivityWorkType;
import com.otms.dailyproductivity.worktype.repository.ProductivityWorkTypeRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductivityWorkTypeService {

    private final ProductivityWorkTypeRepository repository;

    public List<ProductivityWorkTypeResponse> getWorkTypes(
            Boolean active) {

        List<ProductivityWorkType> workTypes =
                active == null
                        ? repository.findAllByOrderByNameAsc()
                        : repository.findAllByActiveOrderByNameAsc(active);

        return workTypes.stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ProductivityWorkTypeResponse createWorkType(
            CreateProductivityWorkTypeRequest request) {

        String name = normalizeName(request.name());

        if (repository.existsByNameIgnoreCase(name)) {
            throw new ConflictException(
                    "Work type already exists: " + name
            );
        }

        ProductivityWorkType workType =
                new ProductivityWorkType();

        workType.setName(name);
        workType.setTarget(request.target());
        workType.setActive(request.active());

        try {
            return toResponse(repository.saveAndFlush(workType));
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException(
                    "Work type already exists: " + name
            );
        }
    }

    @Transactional
    public ProductivityWorkTypeResponse updateWorkType(
            Long id,
            UpdateProductivityWorkTypeRequest request) {

        ProductivityWorkType workType =
                repository.findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Work type not found: " + id
                                )
                        );

        if (!Objects.equals(
                workType.getVersion(),
                request.version())) {

            throw new ConflictException(
                    "Work type was modified by another user. "
                            + "Refresh and try again."
            );
        }

        String name = normalizeName(request.name());

        if (repository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ConflictException(
                    "Work type already exists: " + name
            );
        }

        workType.setName(name);
        workType.setTarget(request.target());
        workType.setActive(request.active());

        try {
            return toResponse(repository.saveAndFlush(workType));
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException(
                    "Work type already exists: " + name
            );
        }
    }

    private String normalizeName(String name) {

        String normalized = name.trim()
                .replaceAll("\\s+", " ");

        if (normalized.isEmpty()) {
            throw new ConflictException(
                    "Work type name cannot be empty."
            );
        }

        return normalized;
    }

    private ProductivityWorkTypeResponse toResponse(
            ProductivityWorkType workType) {

        return new ProductivityWorkTypeResponse(
                workType.getId(),
                workType.getName(),
                workType.getTarget(),
                workType.isActive(),
                workType.getVersion()
        );
    }
}
