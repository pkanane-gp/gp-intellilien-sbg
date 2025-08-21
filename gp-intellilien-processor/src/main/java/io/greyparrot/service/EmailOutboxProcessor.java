package io.greyparrot.service;

import io.greyparrot.model.EmailOutbox;
import io.quarkus.mailer.Mail;
import io.quarkus.mailer.Mailer;
import io.quarkus.scheduler.Scheduled;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import javax.enterprise.context.ApplicationScoped;
import javax.inject.Inject;
import javax.transaction.Transactional;
import java.util.Arrays;
import java.util.List;

@ApplicationScoped
public class EmailOutboxProcessor {

    private static final Logger LOGGER = Logger.getLogger(EmailOutboxProcessor.class);

    @Inject
    Mailer mailer;

    @ConfigProperty(name = "email.outbox.processor.enabled", defaultValue = "true")
    boolean processorEnabled;

    @ConfigProperty(name = "email.outbox.processor.batch-size", defaultValue = "10")
    int batchSize;

    @Scheduled(every = "10s")
    @Transactional
    public void processOutboxEmails() {
        if (!processorEnabled) {
            LOGGER.debug("Email outbox processor is disabled");
            return;
        }

        LOGGER.info("🔄 EmailOutboxProcessor scheduled task executing at: " + java.time.ZonedDateTime.now());
        
        try {
            processPendingEmails();
            processFailedRetryableEmails();
        } catch (Exception e) {
            LOGGER.error("Error processing email outbox", e);
        }
    }

    @Transactional
    public void processPendingEmails() {
        List<EmailOutbox> pendingEmails = EmailOutbox.findPendingEmails();
        
        if (pendingEmails.isEmpty()) {
            return;
        }

        LOGGER.info("Processing " + Math.min(pendingEmails.size(), batchSize) + " pending emails");

        for (int i = 0; i < Math.min(pendingEmails.size(), batchSize); i++) {
            EmailOutbox emailOutbox = pendingEmails.get(i);
            processEmail(emailOutbox);
        }
    }

    @Transactional
    public void processFailedRetryableEmails() {
        List<EmailOutbox> retryableEmails = EmailOutbox.findFailedRetryableEmails();
        
        if (retryableEmails.isEmpty()) {
            return;
        }

        LOGGER.info("Retrying " + Math.min(retryableEmails.size(), batchSize) + " failed emails");

        for (int i = 0; i < Math.min(retryableEmails.size(), batchSize); i++) {
            EmailOutbox emailOutbox = retryableEmails.get(i);
            processEmail(emailOutbox);
        }
    }

    private void processEmail(EmailOutbox emailOutbox) {
        try {
            // Mark as processing to prevent duplicate processing
            emailOutbox.markAsProcessing();

            // Parse recipient emails from JSON array format
            List<String> recipients = parseRecipientEmails(emailOutbox.recipientEmails);
            
            // Create and send email as HTML
            Mail mail = Mail.withHtml(recipients.get(0), emailOutbox.subject, emailOutbox.body);
            
            // Add additional recipients if any
            if (recipients.size() > 1) {
                for (int i = 1; i < recipients.size(); i++) {
                    mail.addCc(recipients.get(i));
                }
            }

            // Send the email
            mailer.send(mail);

            // Mark as sent
            emailOutbox.markAsSent();
            
            LOGGER.info("Successfully sent email for outbox ID: " + emailOutbox.id + 
                       " (related to " + emailOutbox.relatedEntityType + " ID: " + emailOutbox.relatedEntityId + ")");

        } catch (Exception e) {
            String errorMessage = "Failed to send email: " + e.getMessage();
            LOGGER.error(errorMessage + " for outbox ID: " + emailOutbox.id, e);
            
            emailOutbox.markAsFailed(errorMessage);
            
            if (emailOutbox.retryCount >= emailOutbox.maxRetries) {
                LOGGER.warn("Email outbox ID " + emailOutbox.id + " has exceeded max retries (" + 
                           emailOutbox.maxRetries + "). Will not retry again.");
            }
        }
    }

    private List<String> parseRecipientEmails(String recipientEmailsJson) {
        try {
            // Simple JSON array parsing - remove brackets and quotes, split by comma
            String cleaned = recipientEmailsJson.replaceAll("[\\[\\]\"]", "").trim();
            if (cleaned.isEmpty()) {
                throw new IllegalArgumentException("No recipient emails found");
            }
            return Arrays.asList(cleaned.split("\\s*,\\s*"));
        } catch (Exception e) {
            LOGGER.error("Failed to parse recipient emails from JSON: " + recipientEmailsJson, e);
            throw new RuntimeException("Invalid recipient email format", e);
        }
    }

    // Manual trigger method for testing or admin purposes
    @Transactional
    public void processEmailById(Long emailOutboxId) {
        EmailOutbox emailOutbox = EmailOutbox.findById(emailOutboxId);
        if (emailOutbox != null && (emailOutbox.status == EmailOutbox.EmailStatus.PENDING || 
                                   emailOutbox.status == EmailOutbox.EmailStatus.FAILED)) {
            processEmail(emailOutbox);
        } else {
            throw new IllegalArgumentException("Email outbox not found or not in processable state: " + emailOutboxId);
        }
    }

    // Health check method
    public String getProcessorStatus() {
        return String.format("EmailOutboxProcessor - Enabled: %s, Batch Size: %d", 
                           processorEnabled, batchSize);
    }
}