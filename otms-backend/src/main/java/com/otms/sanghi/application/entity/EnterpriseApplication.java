package com.otms.sanghi.application.entity;

import com.otms.common.entity.BaseEntity;
import com.otms.sanghi.permission.entity.Permission;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "applications")
@Getter @Setter
public class EnterpriseApplication extends BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true, updatable = false, length = 60)
    private String code;
    @Column(nullable = false, length = 150)
    private String name;
    @Column(length = 500)
    private String description;
    @Column(name = "icon_identifier", length = 80)
    private String iconIdentifier;
    @Column(name = "internal_route", length = 255)
    private String internalRoute;
    @Column(name = "external_url", length = 500)
    private String externalUrl;
    @Column(name = "display_order", nullable = false)
    private int displayOrder;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ApplicationAvailability availability = ApplicationAvailability.UPCOMING;
    @Column(nullable = false)
    private boolean active = true;
    @Column(name = "show_upcoming_to_all", nullable = false)
    private boolean showUpcomingToAll = true;
    @Version
    private Long version;
    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "application_permissions", joinColumns = @JoinColumn(name = "application_id"), inverseJoinColumns = @JoinColumn(name = "permission_id"))
    private Set<Permission> permissions = new HashSet<>();
}
