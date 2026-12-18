package com.otms.employee.repository;

import com.otms.employee.entity.Employee;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.domain.Specification;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EmployeeRepository
        extends JpaRepository<Employee, Long>,
        JpaSpecificationExecutor<Employee> {

    boolean existsByEmployeeCode(String employeeCode);

    Optional<Employee> findByEmployeeCode(
            String employeeCode
    );

    java.util.List<Employee> findByDepartment_IdAndMainKarigerTrue(Long departmentId);

    java.util.List<Employee> findByDepartment_IdOrderByFullNameAsc(Long departmentId);

    boolean existsByMainKarigerEmployee_Id(Long mainKarigerId);

    Optional<Employee> findByIdAndActiveTrue(
            Long id
    );

    @EntityGraph(attributePaths = "department")
    @Query("select e from Employee e where e.active = true and not exists (select u.id from User u where u.employee = e) order by e.fullName, e.id")
    java.util.List<Employee> findAvailableForUserAccounts();

    boolean existsByDepartment_IdAndActiveTrue(
            Long departmentId
    );

    long countByDepartment_IdAndActiveTrue(
            Long departmentId
    );

    @Override
    @EntityGraph(attributePaths = "department")
    Page<Employee> findAll(
            Specification<Employee> specification,
            Pageable pageable
    );

    @Override
    @EntityGraph(attributePaths = "department")
    Optional<Employee> findById(Long id);
}
