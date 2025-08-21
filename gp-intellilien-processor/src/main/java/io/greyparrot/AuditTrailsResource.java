package io.greyparrot;

import io.greyparrot.model.AuditTrail;
import io.greyparrot.model.EmailOutbox;
import io.greyparrot.model.MonitoringRecord;

import javax.ws.rs.*;
import javax.ws.rs.core.MediaType;
import javax.ws.rs.core.Response;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Path("/audit-trails")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AuditTrailsResource {

    @GET
    public Response getAuditTrails(
            @QueryParam("page") @DefaultValue("1") int page,
            @QueryParam("limit") @DefaultValue("50") int limit,
            @QueryParam("search") String search,
            @QueryParam("event_type") String eventType,
            @QueryParam("status") String status,
            @QueryParam("date_from") String dateFrom,
            @QueryParam("date_to") String dateTo) {

        // Combine audit events from audit_trail table and legacy data sources
        List<Map<String, Object>> auditEvents = new ArrayList<>();
        
        // Get audit trail records (new dedicated audit events)
        List<AuditTrail> auditTrails = AuditTrail.listAll();
        for (AuditTrail audit : auditTrails) {
            Map<String, Object> event = new HashMap<>();
            event.put("id", "AUDIT_" + audit.id);
            event.put("eventType", audit.eventType);
            event.put("description", audit.description);
            event.put("entityType", audit.entityType);
            event.put("entityId", audit.entityId);
            event.put("status", audit.status);
            event.put("timestamp", audit.timestamp.format(DateTimeFormatter.ISO_OFFSET_DATE_TIME));
            event.put("userId", audit.userId);
            event.put("userEmail", audit.userEmail);
            event.put("ipAddress", audit.ipAddress);
            event.put("details", audit.details != null ? audit.details : "{}");
            
            auditEvents.add(event);
        }
        
        // Get monitoring records
        List<MonitoringRecord> monitoringRecords = MonitoringRecord.listAll();
        for (MonitoringRecord record : monitoringRecords) {
            Map<String, Object> event = new HashMap<>();
            event.put("id", "MR_" + record.id);
            event.put("eventType", "MONITORING_RECORD_CREATED");
            event.put("description", "BCB Trade Loan monitoring record created for loan: " + record.sourceLoanId);
            event.put("entityType", "MonitoringRecord");
            event.put("entityId", record.id);
            event.put("status", "SUCCESS");
            event.put("timestamp", record.createdAt.format(DateTimeFormatter.ISO_OFFSET_DATE_TIME));
            
            Map<String, Object> details = new HashMap<>();
            details.put("loanId", record.sourceLoanId);
            details.put("accountId", record.sourceAccountId);
            details.put("loanAmount", record.loanAmount);
            details.put("interestRate", record.interestRate);
            details.put("workflowStatus", record.workflowStatus);
            event.put("details", details);
            
            event.put("userId", null);
            event.put("userEmail", null);
            event.put("ipAddress", "127.0.0.1");
            
            auditEvents.add(event);
        }
        
        // Get email notifications
        List<EmailOutbox> emailNotifications = EmailOutbox.listAll();
        for (EmailOutbox email : emailNotifications) {
            Map<String, Object> event = new HashMap<>();
            event.put("id", "EMAIL_" + email.id);
            
            if ("SENT".equals(email.status.toString())) {
                event.put("eventType", "EMAIL_NOTIFICATION_SENT");
                event.put("status", "SUCCESS");
            } else if ("FAILED".equals(email.status.toString())) {
                event.put("eventType", "EMAIL_NOTIFICATION_FAILED");
                event.put("status", "FAILED");
            } else {
                event.put("eventType", "EMAIL_NOTIFICATION_QUEUED");
                event.put("status", "PENDING");
            }
            
            event.put("description", "Email notification: " + email.subject);
            event.put("entityType", email.relatedEntityType);
            event.put("entityId", email.relatedEntityId);
            event.put("timestamp", email.createdAt.format(DateTimeFormatter.ISO_OFFSET_DATE_TIME));
            
            Map<String, Object> details = new HashMap<>();
            details.put("subject", email.subject);
            details.put("recipientGroup", email.recipientGroup);
            details.put("retryCount", email.retryCount);
            details.put("maxRetries", email.maxRetries);
            if (email.errorMessage != null) {
                details.put("errorMessage", email.errorMessage);
            }
            event.put("details", details);
            
            event.put("userId", null);
            event.put("userEmail", null);
            event.put("ipAddress", "127.0.0.1");
            
            auditEvents.add(event);
        }
        
        // Sort by timestamp (most recent first)
        auditEvents.sort((a, b) -> {
            String timestampA = (String) a.get("timestamp");
            String timestampB = (String) b.get("timestamp");
            return timestampB.compareTo(timestampA);
        });
        
        // Apply filters
        List<Map<String, Object>> filteredEvents = auditEvents.stream()
                .filter(event -> {
                    if (search != null && !search.trim().isEmpty()) {
                        String description = (String) event.get("description");
                        return description.toLowerCase().contains(search.toLowerCase());
                    }
                    return true;
                })
                .filter(event -> {
                    if (eventType != null && !eventType.trim().isEmpty()) {
                        return eventType.equals(event.get("eventType"));
                    }
                    return true;
                })
                .filter(event -> {
                    if (status != null && !status.trim().isEmpty()) {
                        return status.toUpperCase().equals(event.get("status"));
                    }
                    return true;
                })
                .collect(Collectors.toList());
        
        // Calculate pagination
        int totalRecords = filteredEvents.size();
        int totalPages = (int) Math.ceil((double) totalRecords / limit);
        int start = (page - 1) * limit;
        int end = Math.min(start + limit, totalRecords);
        
        List<Map<String, Object>> paginatedEvents = filteredEvents.subList(start, end);
        
        // Build response
        Map<String, Object> response = new HashMap<>();
        response.put("events", paginatedEvents);
        
        Map<String, Object> pagination = new HashMap<>();
        pagination.put("page", page);
        pagination.put("limit", limit);
        pagination.put("total", totalRecords);
        pagination.put("pages", totalPages);
        response.put("pagination", pagination);
        
        return Response.ok(response).build();
    }

    @GET
    @Path("/{id}")
    public Response getAuditTrailById(@PathParam("id") String id) {
        // For now, return a not found response
        return Response.status(Response.Status.NOT_FOUND)
                .entity(Map.of("error", "Audit trail not found"))
                .build();
    }

    @GET
    @Path("/stats")
    public Response getAuditTrailStats() {
        long totalMonitoringRecords = MonitoringRecord.count();
        long totalEmailNotifications = EmailOutbox.count();
        long sentEmails = EmailOutbox.count("status", EmailOutbox.EmailStatus.SENT);
        long failedEmails = EmailOutbox.count("status", EmailOutbox.EmailStatus.FAILED);
        long pendingEmails = EmailOutbox.count("status", EmailOutbox.EmailStatus.PENDING);
        
        Map<String, Object> stats = new HashMap<>();
        stats.put("total", totalMonitoringRecords + totalEmailNotifications);
        stats.put("todayCount", totalMonitoringRecords + totalEmailNotifications); // Simplified
        stats.put("successCount", totalMonitoringRecords + sentEmails);
        stats.put("failedCount", failedEmails);
        stats.put("pendingCount", pendingEmails);
        
        return Response.ok(stats).build();
    }
}