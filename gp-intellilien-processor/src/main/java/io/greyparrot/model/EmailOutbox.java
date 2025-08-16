package io.greyparrot.model;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.Table;
import javax.persistence.Enumerated;
import javax.persistence.EnumType;
import java.time.ZonedDateTime;
import java.util.List;

@Entity
@Table(name = "email_outbox")
public class EmailOutbox extends PanacheEntity {
    
    @Column(name = "recipient_group", nullable = false)
    public String recipientGroup;
    
    @Column(name = "recipient_emails", columnDefinition = "TEXT")
    public String recipientEmails; // JSON array of email addresses
    
    @Column(name = "subject", nullable = false)
    public String subject;
    
    @Column(name = "body", columnDefinition = "TEXT", nullable = false)
    public String body;
    
    @Column(name = "template_name")
    public String templateName; // For future notification service integration
    
    @Column(name = "template_variables", columnDefinition = "TEXT")
    public String templateVariables; // JSON for template variables
    
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    public EmailStatus status = EmailStatus.PENDING;
    
    @Column(name = "created_at", nullable = false)
    public ZonedDateTime createdAt;
    
    @Column(name = "scheduled_at")
    public ZonedDateTime scheduledAt;
    
    @Column(name = "sent_at")
    public ZonedDateTime sentAt;
    
    @Column(name = "retry_count")
    public int retryCount = 0;
    
    @Column(name = "max_retries")
    public int maxRetries = 3;
    
    @Column(name = "error_message", columnDefinition = "TEXT")
    public String errorMessage;
    
    @Column(name = "related_entity_type")
    public String relatedEntityType; // e.g., "MonitoringRecord"
    
    @Column(name = "related_entity_id")
    public Long relatedEntityId;

    public enum EmailStatus {
        PENDING,
        PROCESSING,
        SENT,
        FAILED,
        CANCELLED
    }
    
    // Helper methods for querying
    public static List<EmailOutbox> findPendingEmails() {
        return find("status = ?1 AND (scheduledAt IS NULL OR scheduledAt <= ?2)", 
                   EmailStatus.PENDING, ZonedDateTime.now()).list();
    }
    
    public static List<EmailOutbox> findFailedRetryableEmails() {
        return find("status = ?1 AND retryCount < maxRetries", EmailStatus.FAILED).list();
    }
    
    public void markAsSent() {
        this.status = EmailStatus.SENT;
        this.sentAt = ZonedDateTime.now();
        this.persist();
    }
    
    public void markAsFailed(String errorMessage) {
        this.status = EmailStatus.FAILED;
        this.errorMessage = errorMessage;
        this.retryCount++;
        this.persist();
    }
    
    public void markAsProcessing() {
        this.status = EmailStatus.PROCESSING;
        this.persist();
    }
}