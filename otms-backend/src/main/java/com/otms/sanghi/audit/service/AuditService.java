package com.otms.sanghi.audit.service;

import com.otms.sanghi.audit.dto.AuditLogResponse;
import com.otms.sanghi.audit.entity.AuditLog;
import com.otms.sanghi.audit.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.prepost.PreAuthorize;

@Service
@RequiredArgsConstructor
public class AuditService {
    private final AuditLogRepository repository;

    @Transactional
    public void record(String action, String targetType, Long targetId, String details) {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        AuditLog log = new AuditLog();
        log.setActorUsername(authentication == null ? "SYSTEM" : authentication.getName());
        log.setAction(action);
        log.setTargetType(targetType);
        log.setTargetId(targetId);
        log.setDetails(details);
        repository.save(log);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasAuthority('AUDIT_VIEW')")
    public Page<AuditLogResponse> list(String actor, String targetType, Pageable pageable) {
        return repository.findAll((root, query, cb) -> {
            var predicate = cb.conjunction();
            if (actor != null && !actor.isBlank()) predicate = cb.and(predicate, cb.equal(root.get("actorUsername"), actor));
            if (targetType != null && !targetType.isBlank()) predicate = cb.and(predicate, cb.equal(root.get("targetType"), targetType));
            return predicate;
        }, pageable).map(p -> new AuditLogResponse(p.getId(), p.getActorUsername(), p.getAction(),
                p.getTargetType(), p.getTargetId(), p.getDetails(), p.getOccurredAt()));
    }
}
