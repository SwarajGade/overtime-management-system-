package com.otms.overtime.entity;

import com.otms.common.entity.BaseEntity;
import com.otms.common.enums.OvertimeStatus;
import com.otms.department.entity.Department;
import com.otms.sanghi.user.entity.User;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "ot_requests")
public class OvertimeRequest extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "supervisor_id", nullable = false)
    private User supervisor;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "department_id", nullable = false)
    private Department department;

    @Column(name = "work_date", nullable = false)
    private LocalDate workDate;

    @Column(name = "backdate_reason", length = 500)
    private String backdateReason;

    @Column(name = "backdate_policy_applied", nullable = false)
    private boolean backdatePolicyApplied;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private OvertimeStatus status =
            OvertimeStatus.DRAFT;

    @Column(name = "submitted_at")
    private Instant submittedAt;

    @OneToMany(
            mappedBy = "overtimeRequest",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    @OrderBy("id ASC")
    private List<OvertimeRequestItem> items =
            new ArrayList<>();

    @Version
    @Column(nullable = false)
    private Long version;

    public void addItem(OvertimeRequestItem item) {

        items.add(item);

        item.setOvertimeRequest(this);
    }

    public void clearItems() {

        items.forEach(
                item -> item.setOvertimeRequest(null)
        );

        items.clear();
    }
}
