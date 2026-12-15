package com.otms.outpass.repository;

import com.otms.outpass.entity.OutpassType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OutpassTypeRepository
        extends JpaRepository<OutpassType, Long>,
        JpaSpecificationExecutor<OutpassType> {

    boolean existsByCode(String code);

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot( String name, Long id);

    Optional<OutpassType> findByCode(String code);

    Page<OutpassType> findByActive( boolean active, Pageable pageable);

    List<OutpassType> findAllByActiveTrueOrderByNameAsc();
}