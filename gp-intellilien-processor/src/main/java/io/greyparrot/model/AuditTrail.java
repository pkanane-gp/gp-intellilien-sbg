package io.greyparrot.model;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
import javax.persistence.*;
import java.time.ZonedDateTime;
import java.util.List;

@Entity
@Table(name = "audit_trail")
public class AuditTrail extends PanacheEntity {

    @Column(name = "event_type", nullable = false)
    public String eventType;

    @Column(name = "description", nullable = false)
    public String description;

    @Column(name = "entity_type")
    public String entityType;

    @Column(name = "entity_id")
    public Long entityId;

    @Column(name = "status", nullable = false)
    public String status;

    @Column(name = "details", columnDefinition = "TEXT")
    public String details;

    @Column(name = "user_id")
    public String userId;

    @Column(name = "user_email")
    public String userEmail;

    @Column(name = "ip_address")
    public String ipAddress;

    @Column(name = "timestamp", nullable = false)
    public ZonedDateTime timestamp;

    @PrePersist
    protected void onCreate() {
        if (timestamp == null) {
            timestamp = ZonedDateTime.now();
        }
    }

    public static List<AuditTrail> findByEntityType(String entityType) {
        return list("entityType = ?1 ORDER BY timestamp DESC", entityType);
    }

    public static List<AuditTrail> findByEntityId(String entityType, Long entityId) {
        return list("entityType = ?1 AND entityId = ?2 ORDER BY timestamp DESC", entityType, entityId);
    }

    public static List<AuditTrail> findByEventType(String eventType) {
        return list("eventType = ?1 ORDER BY timestamp DESC", eventType);
    }

    public static List<AuditTrail> findRecent(int limit) {
        return list("ORDER BY timestamp DESC", limit);
    }
}