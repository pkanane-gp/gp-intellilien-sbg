package io.greyparrot;

import io.greyparrot.model.MonitoringRecord;
import io.greyparrot.model.AccountMonitoring;

import javax.transaction.Transactional;
import javax.ws.rs.*;
import javax.ws.rs.core.MediaType;
import javax.ws.rs.core.Response;
import java.time.ZonedDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Path("/loan-monitoring")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class LoanMonitoringResource {

    @GET
    public Response getLoans() {
        List<MonitoringRecord> loans = MonitoringRecord.listAll();
        
        // Update status to MONITORING for loans with active accounts
        for (MonitoringRecord loan : loans) {
            if (AccountMonitoring.hasActiveAccounts(loan.id) && 
                !"MONITORING".equals(loan.workflowStatus) && 
                !"APPROVED".equals(loan.workflowStatus) && 
                !"REJECTED".equals(loan.workflowStatus)) {
                loan.workflowStatus = "MONITORING";
            }
        }
        
        return Response.ok(loans).build();
    }

    @GET
    @Path("/{id}")
    public Response getLoanById(@PathParam("id") Long id) {
        MonitoringRecord loan = MonitoringRecord.findById(id);
        if (loan == null) {
            return Response.status(Response.Status.NOT_FOUND)
                    .entity(Map.of("error", "Loan monitoring record not found"))
                    .build();
        }
        
        // Update status to MONITORING if accounts are configured
        if (AccountMonitoring.hasActiveAccounts(loan.id) && 
            !"MONITORING".equals(loan.workflowStatus) && 
            !"APPROVED".equals(loan.workflowStatus) && 
            !"REJECTED".equals(loan.workflowStatus)) {
            loan.workflowStatus = "MONITORING";
        }
        
        return Response.ok(loan).build();
    }

    @PUT
    @Path("/{id}/status")
    @Transactional
    public Response updateLoanStatus(@PathParam("id") Long id, Map<String, Object> payload) {
        MonitoringRecord loan = MonitoringRecord.findById(id);
        if (loan == null) {
            return Response.status(Response.Status.NOT_FOUND)
                    .entity(Map.of("error", "Loan monitoring record not found"))
                    .build();
        }

        String status = (String) payload.get("status");
        String notes = (String) payload.get("notes");

        if (status != null) {
            loan.workflowStatus = status;
        }
        if (notes != null) {
            loan.processingNotes = notes;
        }
        loan.workflowLastUpdate = ZonedDateTime.now();

        loan.persist();

        Map<String, Object> response = new HashMap<>();
        response.put("id", loan.id);
        response.put("status", loan.workflowStatus);
        response.put("notes", loan.processingNotes);
        response.put("lastUpdate", loan.workflowLastUpdate);

        return Response.ok(response).build();
    }

    @GET
    @Path("/stats")
    public Response getLoanStats() {
        long totalLoans = MonitoringRecord.count();
        
        List<MonitoringRecord> allLoans = MonitoringRecord.listAll();
        double totalAmount = allLoans.stream()
                .mapToDouble(loan -> loan.loanAmount.doubleValue())
                .sum();
        
        double avgInterestRate = allLoans.stream()
                .mapToDouble(loan -> loan.interestRate.doubleValue())
                .average()
                .orElse(0.0);

        Map<String, Long> statusBreakdown = new HashMap<>();
        for (MonitoringRecord loan : allLoans) {
            statusBreakdown.merge(loan.workflowStatus, 1L, Long::sum);
        }

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalLoans", totalLoans);
        stats.put("totalAmount", totalAmount);
        stats.put("averageInterestRate", avgInterestRate);
        stats.put("statusBreakdown", statusBreakdown);

        return Response.ok(stats).build();
    }
}