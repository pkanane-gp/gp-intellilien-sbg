package io.greyparrot;

import io.greyparrot.dto.Transaction;
import io.greyparrot.model.TransactionRecord;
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
public class CreateTransactionRecord {

    @Inject
    EmailTemplateService templateService;

    @Inject
    ObjectMapper objectMapper;

    @ConfigProperty(name = "email.transaction-monitoring.enabled", defaultValue = "true")
    boolean emailEnabled;

    @ConfigProperty(name = "email.transaction-monitoring.recipient-group", defaultValue = "transaction-monitoring-team@greyparrot.io")
    String recipientGroup;

    @ConfigProperty(name = "email.transaction-monitoring.subject-template", defaultValue = "New Transaction Monitoring Record Created - ID: {{recordId}}")
    String subjectTemplate;

    @ConfigProperty(name = "email.transaction-monitoring.template-name", defaultValue = "transaction-monitoring-created")
    String templateName;

    @ConfigProperty(name = "email.transaction-monitoring.dashboard-url", defaultValue = "http://localhost:4200/transactions-monitoring")
    String dashboardUrl;

    @ConfigProperty(name = "email.transaction-monitoring.frontend-url", defaultValue = "http://localhost:4200")
    String frontendUrl;

    @Transactional
    public void executeWorkItem(@Named("TransactionPayload") Transaction transactionData) {
        System.out.println("🔥 KOGITO SERVICE CALLED: CreateTransactionRecord.executeWorkItem()");
        System.out.println("🔥 TransactionData received: " + (transactionData != null ? "NOT NULL" : "NULL"));
        
        if (transactionData != null) {
            System.out.println("🔥 Processing transaction: " + transactionData.getTransactionId());
            System.out.println("🔥 Email enabled: " + emailEnabled);
            TransactionRecord record = new TransactionRecord();

            record.sourceTransactionId = transactionData.getTransactionId();
            record.sourceAccountId = transactionData.getAccountId();
            record.debitAccountId = transactionData.getDebitAccountId();
            record.creditAccountId = transactionData.getCreditAccountId();
            record.amount = transactionData.getAmount();
            record.currency = transactionData.getCurrency();
            record.status = transactionData.getStatus();
            record.reference = transactionData.getReference();
            record.description = transactionData.getDescription();
            record.transactionDate = transactionData.getTransactionDate();
            record.transactionType = transactionData.getTransactionType();
            
            record.workflowStatus = "RECEIVED";
            record.workflowLastUpdate = ZonedDateTime.now();
            record.createdAt = ZonedDateTime.now();
            
            System.out.println("🔥 About to persist transaction record...");
            record.persist();
            System.out.println("🔥 Successfully saved transaction record with ID: " + record.id);

            if (emailEnabled) {
                System.out.println("🔥 Creating email notification for transaction record ID: " + record.id);
                createEmailNotification(record);
            } else {
                System.out.println("🔥 Email notifications are DISABLED");
            }
        } else {
            System.err.println("Could not create transaction record because TransactionPayload was null.");
        }
    }

    private void createEmailNotification(TransactionRecord record) {
        try {
            EmailOutbox emailOutbox = new EmailOutbox();
            emailOutbox.recipientGroup = recipientGroup;
            Map<String, Object> templateVariables = buildTemplateVariables(record);
            
            emailOutbox.recipientEmails = "[\"" + recipientGroup + "\"]";
            emailOutbox.subject = processTemplate(subjectTemplate, templateVariables);
            emailOutbox.body = templateService.renderTemplate(templateName, templateVariables, "html");
            emailOutbox.templateName = templateName;
            emailOutbox.templateVariables = objectMapper.writeValueAsString(templateVariables);
            emailOutbox.relatedEntityType = "TransactionRecord";
            emailOutbox.relatedEntityId = record.id;
            emailOutbox.createdAt = ZonedDateTime.now();
            emailOutbox.status = EmailOutbox.EmailStatus.PENDING;

            emailOutbox.persist();
            
            System.out.println("Email notification queued for transaction record ID: " + record.id);
        } catch (Exception e) {
            System.err.println("Failed to queue email notification for transaction record " + record.id + ": " + e.getMessage());
            throw new RuntimeException("Failed to queue email notification", e);
        }
    }

    private Map<String, Object> buildTemplateVariables(TransactionRecord record) {
        Map<String, Object> variables = new HashMap<>();
        
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss z");
        
        variables.put("recordId", record.id);
        variables.put("transactionId", record.sourceTransactionId);
        variables.put("accountId", record.sourceAccountId);
        variables.put("debitAccountId", record.debitAccountId);
        variables.put("creditAccountId", record.creditAccountId);
        variables.put("amount", String.format("%.4f", record.amount));
        variables.put("currency", record.currency);
        variables.put("status", record.status);
        variables.put("reference", record.reference);
        variables.put("description", record.description);
        variables.put("transactionDate", record.transactionDate != null ? record.transactionDate.format(formatter) : "N/A");
        variables.put("transactionType", record.transactionType);
        variables.put("workflowStatus", record.workflowStatus);
        variables.put("createdAt", record.createdAt.format(formatter));
        variables.put("currentDate", ZonedDateTime.now().format(formatter));
        variables.put("dashboardUrl", dashboardUrl);
        variables.put("configureTransactionUrl", frontendUrl + "/transactions-monitoring/" + record.id);
        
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