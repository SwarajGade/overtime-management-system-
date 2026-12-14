package com.otms.employee.specification;

import com.otms.employee.entity.Employee;

import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.JoinType;

import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public final class EmployeeSpecification {

    private EmployeeSpecification() {
    }

    public static Specification<Employee> filter(
            String search,
            Long departmentId,
            Long mainKarigerId,
            Long employeeId,
            Boolean active) {

        return (root, query, criteriaBuilder) -> {

            List<Predicate> predicates =
                    new ArrayList<>();

            if (search != null && !search.isBlank()) {

                String normalizedSearch = search
                        .trim()
                        .toLowerCase(Locale.ROOT)
                        .replace("\\", "\\\\")
                        .replace("%", "\\%")
                        .replace("_", "\\_");

                String pattern =
                        "%" + normalizedSearch + "%";

                Predicate codePredicate =
                        criteriaBuilder.like(
                                criteriaBuilder.lower(
                                        root.get("employeeCode")
                                ),
                                pattern,
                                '\\'
                        );

                Predicate namePredicate =
                        criteriaBuilder.like(
                                criteriaBuilder.lower(
                                        root.get("fullName")
                                ),
                                pattern,
                                '\\'
                        );

                Predicate designationPredicate =
                        criteriaBuilder.like(
                                criteriaBuilder.lower(
                                        root.get("designation")
                                ),
                                pattern,
                                '\\'
                        );

                predicates.add(
                        criteriaBuilder.or(
                                codePredicate,
                                namePredicate,
                                designationPredicate
                        )
                );
            }

            if (departmentId != null) {

                predicates.add(
                        criteriaBuilder.equal(
                                root.get("department").get("id"),
                                departmentId
                        )
                );
            }

            if (mainKarigerId != null) {
                predicates.add(criteriaBuilder.or(
                        criteriaBuilder.equal(root.get("id"), mainKarigerId),
                        criteriaBuilder.equal(root.join("mainKarigerEmployee", JoinType.LEFT).get("id"), mainKarigerId)));
            }

            if (employeeId != null) {
                predicates.add(criteriaBuilder.equal(root.get("id"), employeeId));
            }

            if (active != null) {

                predicates.add(
                        criteriaBuilder.equal(
                                root.get("active"),
                                active
                        )
                );
            }

            return criteriaBuilder.and(
                    predicates.toArray(Predicate[]::new)
            );
        };
    }
    public static Specification<Employee> assignedToSupervisor(
            Long supervisorId,
            List<Long> employeeIds,
            List<Long> departmentIds) {

        return (root, query, cb) -> {

            if (employeeIds.isEmpty()
                    || departmentIds.isEmpty()) {

                return cb.disjunction();
            }

            return cb.and(

                    root.get("id").in(employeeIds),

                    root.get("department")
                            .get("id")
                            .in(departmentIds),

                    cb.isTrue(root.get("active")),

                    cb.isTrue(
                            root.get("department").get("active")
                    )
            );
        };
    }

    public static Specification<Employee> assignedDepartments(
            List<Long> departmentIds) {

        return (root, query, cb) -> {

            if (departmentIds.isEmpty()) {

                return cb.disjunction();
            }

            return cb.and(

                    root.get("department")
                            .get("id")
                            .in(departmentIds),

                    cb.isTrue(
                            root.get("department").get("active")
                    )
            );
        };
    }
}
