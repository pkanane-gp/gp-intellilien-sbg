package io.greyparrot.service;

import io.greyparrot.model.AuditTrail;
import org.jboss.logging.Logger;

import javax.enterprise.context.ApplicationScoped;
import javax.transaction.Transactional;
import java.time.ZonedDateTime;
import java.util.Map;
import com.fasterxml.jackson.databind.ObjectMapper;

@ApplicationScoped
public class AuditService {

    private static final Logger LOGGER = Logger.getLogger(AuditService.class);
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Transactional
    public void logEvent(String eventType, String description, String entityType, Long entityId, 
                        String status, Map<String, Object> details, String userId) {
        try {
            AuditTrail audit = new AuditTrail();
            audit.eventType = eventType;
            audit.description = description;
            audit.entityType = entityType;
            audit.entityId = entityId;
            audit.status = status;
            audit.details = details != null ? objectMapper.writeValueAsString(details) : null;
            audit.userId = userId;
            audit.ipAddress = "127.0.0.1"; // In a real app, extract from request
            audit.timestamp = ZonedDateTime.now();
            
            audit.persist();
            
            LOGGER.info("Audit event logged: " + eventType + " for " + entityType + " " + entityId);
        } catch (Exception e) {
            LOGGER.error("Failed to log audit event: " + eventType, e);
        }
    }

    public void logAccountAdded(Long monitoringRecordId, String accountNumber, String accountType, String userId) {
        Map<String, Object> details = Map.of(
            "monitoringRecordId", monitoringRecordId,
            "accountNumber", accountNumber,
            "accountType", accountType,
            "action", "ADDED"
        );
        
        logEvent(
            "ACCOUNT_MONITORING_CONFIGURED",
            "Bank account " + accountNumber + " added for monitoring to loan record " + monitoringRecordId,
            "AccountMonitoring",
            monitoringRecordId,
            "SUCCESS",
            details,
            userId
        );
    }

    public void logAccountRemoved(Long monitoringRecordId, String accountNumber, String accountType, String userId) {
        Map<String, Object> details = Map.of(
            "monitoringRecordId", monitoringRecordId,
            "accountNumber", accountNumber,
            "accountType", accountType,
            "action", "REMOVED"
        );
        
        logEvent(
            "ACCOUNT_MONITORING_REMOVED",
            "Bank account " + accountNumber + " removed from monitoring for loan record " + monitoringRecordId,
            "AccountMonitoring",
            monitoringRecordId,
            "SUCCESS",
            details,
            userId
        );
    }
}