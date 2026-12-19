package com.otms.sanghi.application.repository;

import com.otms.sanghi.application.entity.EnterpriseApplication;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface EnterpriseApplicationRepository extends JpaRepository<EnterpriseApplication, Long> {
    boolean existsByCode(String code);
    @EntityGraph(attributePaths = "permissions")
    @Query("select distinct a from EnterpriseApplication a order by a.displayOrder asc, a.id asc")
    List<EnterpriseApplication> findAllByOrderByDisplayOrderAscIdAsc();
}
