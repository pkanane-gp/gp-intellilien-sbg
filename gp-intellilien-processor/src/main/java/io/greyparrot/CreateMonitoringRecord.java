package io.greyparrot;

import io.greyparrot.dto.Loan;
import io.greyparrot.model.MonitoringRecord;
import io.greyparrot.model.EmailOutbox;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import javax.enterprise.context.ApplicationScoped;
import javax.inject.Named;
import javax.transaction.Transactional;
import java.time.ZonedDateTime;

@ApplicationScoped
public class CreateMonitoringRecord {

    @ConfigProperty(name = "email.loan-monitoring.enabled", defaultValue = "true")
    boolean emailEnabled;

    @ConfigProperty(name = "email.loan-monitoring.recipient-group", defaultValue = "loan-monitoring-team@greyparrot.io")
    String recipientGroup;

    @ConfigProperty(name = "email.loan-monitoring.subject-template", defaultValue = "New BCB Trade Loan Monitoring Record Created - ID: {recordId}")
    String subjectTemplate;

    // The method name "executeWorkItem" matches the 'serviceoperation' in the BPMN.
    // The @Named("LoanPayload") annotation on the parameter matches the Data Input name.
    @Transactional
    public void executeWorkItem(@Named("LoanPayload") Loan loanData) {
        System.out.println("Executing service method 'CreateMonitoringRecord'...");

        if (loanData != null) {
            MonitoringRecord record = new MonitoringRecord();

            record.sourceLoanId = loanData.getLoanId();
            record.sourceAccountId = loanData.getAccountId();
            record.loanAmount = loanData.getLoanAmount();
            record.interestRate = loanData.getInterestRate();
            record.repaymentFrequency = loanData.getRepaymentFrequency();
            record.loanStartDate = loanData.getStartDate();
            record.loanEndDate = loanData.getEndDate();
            
            record.workflowStatus = "RECEIVED";
            record.workflowLastUpdate = ZonedDateTime.now();
            record.createdAt = ZonedDateTime.now();
            
            record.persist();

            System.out.println("Successfully saved monitoring record with ID: " + record.id);

            // Create email notification using outbox pattern (within same transaction)
            if (emailEnabled) {
                createEmailNotification(record);
            }
        } else {
            System.err.println("Could not create monitoring record because LoanPayload was null.");
        }
    }

    private void createEmailNotification(MonitoringRecord record) {
        try {
            EmailOutbox emailOutbox = new EmailOutbox();
            emailOutbox.recipientGroup = recipientGroup;
            emailOutbox.recipientEmails = "[\"" + recipientGroup + "\"]"; // JSON array format
            emailOutbox.subject = subjectTemplate.replace("{recordId}", record.id.toString());
            emailOutbox.body = buildEmailBody(record);
            emailOutbox.relatedEntityType = "MonitoringRecord";
            emailOutbox.relatedEntityId = record.id;
            emailOutbox.createdAt = ZonedDateTime.now();
            emailOutbox.status = EmailOutbox.EmailStatus.PENDING;

            emailOutbox.persist();
            
            System.out.println("Email notification queued for monitoring record ID: " + record.id);
        } catch (Exception e) {
            System.err.println("Failed to queue email notification for record " + record.id + ": " + e.getMessage());
            // Note: This will cause the entire transaction to rollback if email queueing fails
            throw new RuntimeException("Failed to queue email notification", e);
        }
    }

    private String buildEmailBody(MonitoringRecord record) {
        StringBuilder body = new StringBuilder();
        body.append("A new BCB Trade Loan monitoring record has been created.\n\n");
        body.append("Record Details:\n");
        body.append("- Record ID: ").append(record.id).append("\n");
        body.append("- Source Loan ID: ").append(record.sourceLoanId).append("\n");
        body.append("- Account ID: ").append(record.sourceAccountId).append("\n");
        body.append("- Loan Amount: ").append(record.loanAmount).append("\n");
        body.append("- Interest Rate: ").append(record.interestRate).append("%\n");
        body.append("- Repayment Frequency: ").append(record.repaymentFrequency).append("\n");
        body.append("- Loan Period: ").append(record.loanStartDate).append(" to ").append(record.loanEndDate).append("\n");
        body.append("- Workflow Status: ").append(record.workflowStatus).append("\n");
        body.append("- Created At: ").append(record.createdAt).append("\n\n");
        body.append("Please review this record in the monitoring system.\n");
        body.append("\nThis is an automated notification from the GP Intellilien Processing System.");
        
        return body.toString();
    }
}