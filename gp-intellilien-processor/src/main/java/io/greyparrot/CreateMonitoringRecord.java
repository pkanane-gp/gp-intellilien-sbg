package io.greyparrot;

import io.greyparrot.dto.Loan;
import io.greyparrot.model.MonitoringRecord;
import io.greyparrot.model.EmailOutbox;
import io.greyparrot.service.EmailTemplateService;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import javax.enterprise.context.ApplicationScoped;
import javax.inject.Inject;
import javax.inject.Named;
import javax.transaction.Transactional;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Map;
import com.fasterxml.jackson.databind.ObjectMapper;

@ApplicationScoped
public class CreateMonitoringRecord {

    @Inject
    EmailTemplateService templateService;

    @Inject
    ObjectMapper objectMapper;

    @ConfigProperty(name = "email.loan-monitoring.enabled", defaultValue = "true")
    boolean emailEnabled;

    @ConfigProperty(name = "email.loan-monitoring.recipient-group", defaultValue = "loan-monitoring-team@greyparrot.io")
    String recipientGroup;

    @ConfigProperty(name = "email.loan-monitoring.subject-template", defaultValue = "New BCB Trade Loan Monitoring Record Created - ID: {{recordId}}")
    String subjectTemplate;

    @ConfigProperty(name = "email.loan-monitoring.template-name", defaultValue = "loan-monitoring-created")
    String templateName;

    @ConfigProperty(name = "email.loan-monitoring.dashboard-url", defaultValue = "http://localhost:4200/loans-monitoring")
    String dashboardUrl;

    @ConfigProperty(name = "email.loan-monitoring.frontend-url", defaultValue = "http://localhost:4200")
    String frontendUrl;

    // The method name "executeWorkItem" matches the 'serviceoperation' in the BPMN.
    // The @Named("LoanPayload") annotation on the parameter matches the Data Input name.
    @Transactional
    public void executeWorkItem(@Named("LoanPayload") Loan loanData) {
        System.out.println("🔥 KOGITO SERVICE CALLED: CreateMonitoringRecord.executeWorkItem()");
        System.out.println("🔥 LoanData received: " + (loanData != null ? "NOT NULL" : "NULL"));
        
        if (loanData != null) {
            System.out.println("🔥 Processing loan: " + loanData.getLoanId());
            System.out.println("🔥 Email enabled: " + emailEnabled);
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
            
            System.out.println("🔥 About to persist monitoring record...");
            record.persist();
            System.out.println("🔥 Successfully saved monitoring record with ID: " + record.id);

            // Create email notification using outbox pattern (within same transaction)
            if (emailEnabled) {
                System.out.println("🔥 Creating email notification for record ID: " + record.id);
                createEmailNotification(record);
            } else {
                System.out.println("🔥 Email notifications are DISABLED");
            }
        } else {
            System.err.println("Could not create monitoring record because LoanPayload was null.");
        }
    }

    private void createEmailNotification(MonitoringRecord record) {
        try {
            EmailOutbox emailOutbox = new EmailOutbox();
            emailOutbox.recipientGroup = recipientGroup;
            Map<String, Object> templateVariables = buildTemplateVariables(record);
            
            emailOutbox.recipientEmails = "[\"" + recipientGroup + "\"]"; // JSON array format
            emailOutbox.subject = processTemplate(subjectTemplate, templateVariables);
            emailOutbox.body = templateService.renderTemplate(templateName, templateVariables, "html");
            emailOutbox.templateName = templateName;
            emailOutbox.templateVariables = objectMapper.writeValueAsString(templateVariables);
            emailOutbox.relatedEntityType = "MonitoringRecord";
            emailOutbox.relatedEntityId = record.id;
            emailOutbox.createdAt = ZonedDateTime.now();
            emailOutbox.status = EmailOutbox.EmailStatus.PENDING;

            emailOutbox.persist();
            
            System.out.println("Email notification queued for monitoring record ID: " + record.id);
        } catch (Exception e) {
            System.err.println("Failed to queue email notification for record " + record.id + ": " + e.getMessage());
            throw new RuntimeException("Failed to queue email notification", e);
        }
    }

    private Map<String, Object> buildTemplateVariables(MonitoringRecord record) {
        Map<String, Object> variables = new HashMap<>();
        
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss z");
        DateTimeFormatter dateFormatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");
        
        variables.put("recordId", record.id);
        variables.put("loanId", record.sourceLoanId);
        variables.put("accountId", record.sourceAccountId);
        variables.put("loanAmount", String.format("%.2f", record.loanAmount));
        variables.put("interestRate", String.format("%.2f", record.interestRate));
        variables.put("repaymentFrequency", record.repaymentFrequency);
        variables.put("loanStartDate", record.loanStartDate != null ? record.loanStartDate.format(dateFormatter) : "N/A");
        variables.put("loanEndDate", record.loanEndDate != null ? record.loanEndDate.format(dateFormatter) : "N/A");
        variables.put("workflowStatus", record.workflowStatus);
        variables.put("createdAt", record.createdAt.format(formatter));
        variables.put("currentDate", ZonedDateTime.now().format(formatter));
        variables.put("dashboardUrl", dashboardUrl);
        variables.put("configureAccountsUrl", frontendUrl + "/loans-monitoring/" + record.id);
        
        return variables;
    }
    
    private String processTemplate(String template, Map<String, Object> variables) {
        String result = template;
        for (Map.Entry<String, Object> entry : variables.entrySet()) {
            String placeholder = "{{" + entry.getKey() + "}}";
            String value = entry.getValue() != null ? entry.getValue().toString() : "";
            result = result.replace(placeholder, value);
        }
        return result;
    }
}