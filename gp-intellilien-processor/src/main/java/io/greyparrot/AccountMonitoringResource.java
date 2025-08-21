package io.greyparrot;

import io.greyparrot.model.AccountMonitoring;
import io.greyparrot.model.MonitoringRecord;
import io.greyparrot.service.AuditService;
import org.jboss.logging.Logger;

import javax.inject.Inject;
import javax.transaction.Transactional;
import javax.ws.rs.*;
import javax.ws.rs.core.MediaType;
import javax.ws.rs.core.Response;
import java.time.ZonedDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Path("/account-monitoring")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AccountMonitoringResource {

    private static final Logger LOGGER = Logger.getLogger(AccountMonitoringResource.class);

    @Inject
    AuditService auditService;

    @GET
    @Path("/monitoring-record/{recordId}")
    public Response getAccountsByMonitoringRecord(@PathParam("recordId") Long recordId) {
        try {
            List<AccountMonitoring> accounts = AccountMonitoring.findByMonitoringRecordId(recordId);
            LOGGER.info("Found " + accounts.size() + " active accounts for monitoring record " + recordId);
            return Response.ok(accounts).build();
        } catch (Exception e) {
            LOGGER.error("Error fetching accounts for monitoring record " + recordId, e);
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Failed to fetch accounts")).build();
        }
    }

    @POST
    @Path("/monitoring-record/{recordId}")
    @Transactional
    public Response addAccountToMonitoringRecord(@PathParam("recordId") Long recordId, AccountMonitoringRequest request) {
        try {
            MonitoringRecord monitoringRecord = MonitoringRecord.findById(recordId);
            if (monitoringRecord == null) {
                return Response.status(Response.Status.NOT_FOUND)
                        .entity(Map.of("error", "Monitoring record not found")).build();
            }

            if (request.accountNumber == null || request.accountNumber.trim().isEmpty()) {
                return Response.status(Response.Status.BAD_REQUEST)
                        .entity(Map.of("error", "Account number is required")).build();
            }

            List<AccountMonitoring> existingAccounts = AccountMonitoring.list(
                    "monitoringRecordId = ?1 AND accountNumber = ?2 AND isActive = true", 
                    recordId, request.accountNumber.trim());
            
            if (!existingAccounts.isEmpty()) {
                return Response.status(Response.Status.CONFLICT)
                        .entity(Map.of("error", "Account number already exists for this monitoring record")).build();
            }

            AccountMonitoring account = new AccountMonitoring();
            account.monitoringRecordId = recordId;
            account.accountNumber = request.accountNumber.trim();
            account.accountType = request.accountType != null ? request.accountType : "BANK_ACCOUNT";
            account.description = request.description;
            account.createdBy = request.createdBy != null ? request.createdBy : "user";
            account.persist();

            // Log audit event
            auditService.logAccountAdded(recordId, account.accountNumber, account.accountType, account.createdBy);

            LOGGER.info("Added account " + account.accountNumber + " to monitoring record " + recordId);
            
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("accountId", account.id);
            response.put("message", "Account added successfully");
            
            return Response.status(Response.Status.CREATED).entity(response).build();
        } catch (Exception e) {
            LOGGER.error("Error adding account to monitoring record " + recordId, e);
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Failed to add account")).build();
        }
    }

    @PUT
    @Path("/{accountId}")
    @Transactional
    public Response updateAccount(@PathParam("accountId") Long accountId, AccountMonitoringRequest request) {
        try {
            AccountMonitoring account = AccountMonitoring.findById(accountId);
            if (account == null || !account.isActive) {
                return Response.status(Response.Status.NOT_FOUND)
                        .entity(Map.of("error", "Account not found")).build();
            }

            if (request.accountNumber != null && !request.accountNumber.trim().isEmpty()) {
                List<AccountMonitoring> conflictingAccounts = AccountMonitoring.list(
                        "monitoringRecordId = ?1 AND accountNumber = ?2 AND isActive = true AND id != ?3", 
                        account.monitoringRecordId, request.accountNumber.trim(), accountId);
                
                if (!conflictingAccounts.isEmpty()) {
                    return Response.status(Response.Status.CONFLICT)
                            .entity(Map.of("error", "Account number already exists for this monitoring record")).build();
                }
                account.accountNumber = request.accountNumber.trim();
            }

            if (request.accountType != null) {
                account.accountType = request.accountType;
            }
            if (request.description != null) {
                account.description = request.description;
            }

            account.persist();
            LOGGER.info("Updated account " + accountId);
            
            return Response.ok(Map.of("success", true, "message", "Account updated successfully")).build();
        } catch (Exception e) {
            LOGGER.error("Error updating account " + accountId, e);
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Failed to update account")).build();
        }
    }

    @DELETE
    @Path("/{accountId}")
    @Transactional
    public Response deactivateAccount(@PathParam("accountId") Long accountId) {
        try {
            AccountMonitoring account = AccountMonitoring.findById(accountId);
            if (account == null || !account.isActive) {
                return Response.status(Response.Status.NOT_FOUND)
                        .entity(Map.of("error", "Account not found")).build();
            }

            account.deactivate();
            account.persist();

            // Log audit event
            auditService.logAccountRemoved(account.monitoringRecordId, account.accountNumber, account.accountType, "user");
            
            LOGGER.info("Deactivated account " + accountId);
            return Response.ok(Map.of("success", true, "message", "Account deactivated successfully")).build();
        } catch (Exception e) {
            LOGGER.error("Error deactivating account " + accountId, e);
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Failed to deactivate account")).build();
        }
    }

    @GET
    @Path("/status/{recordId}")
    public Response getMonitoringStatus(@PathParam("recordId") Long recordId) {
        try {
            boolean hasActiveAccounts = AccountMonitoring.hasActiveAccounts(recordId);
            long accountCount = AccountMonitoring.countActiveAccountsByRecordId(recordId);
            
            Map<String, Object> status = new HashMap<>();
            status.put("recordId", recordId);
            status.put("hasActiveAccounts", hasActiveAccounts);
            status.put("accountCount", accountCount);
            status.put("status", hasActiveAccounts ? "MONITORING" : "RECEIVED");
            
            return Response.ok(status).build();
        } catch (Exception e) {
            LOGGER.error("Error getting monitoring status for record " + recordId, e);
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Failed to get monitoring status")).build();
        }
    }

    public static class AccountMonitoringRequest {
        public String accountNumber;
        public String accountType;
        public String description;
        public String createdBy;
    }
}