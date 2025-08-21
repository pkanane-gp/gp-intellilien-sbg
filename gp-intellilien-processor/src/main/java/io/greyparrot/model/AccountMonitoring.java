package io.greyparrot.model;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
import javax.persistence.*;
import java.time.ZonedDateTime;
import java.util.List;

@Entity
@Table(name = "account_monitoring")
public class AccountMonitoring extends PanacheEntity {

    @Column(name = "monitoring_record_id", nullable = false)
    public Long monitoringRecordId;

    @Column(name = "account_number", nullable = false)
    public String accountNumber;

    @Column(name = "account_type")
    public String accountType = "BANK_ACCOUNT";

    @Column(name = "description", length = 500)
    public String description;

    @Column(name = "is_active")
    public Boolean isActive = true;

    @Column(name = "created_at")
    public ZonedDateTime createdAt;

    @Column(name = "updated_at")
    public ZonedDateTime updatedAt;

    @Column(name = "created_by")
    public String createdBy = "system";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "monitoring_record_id", insertable = false, updatable = false)
    public MonitoringRecord monitoringRecord;

    @PrePersist
    protected void onCreate() {
        createdAt = ZonedDateTime.now();
        updatedAt = ZonedDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = ZonedDateTime.now();
    }

    public static List<AccountMonitoring> findByMonitoringRecordId(Long monitoringRecordId) {
        return list("monitoringRecordId = ?1 AND isActive = true", monitoringRecordId);
    }

    public static List<AccountMonitoring> findByAccountNumber(String accountNumber) {
        return list("accountNumber = ?1 AND isActive = true", accountNumber);
    }

    public static long countActiveAccountsByRecordId(Long monitoringRecordId) {
        return count("monitoringRecordId = ?1 AND isActive = true", monitoringRecordId);
    }

    public static boolean hasActiveAccounts(Long monitoringRecordId) {
        return countActiveAccountsByRecordId(monitoringRecordId) > 0;
    }

    public void deactivate() {
        this.isActive = false;
        this.updatedAt = ZonedDateTime.now();
    }
}