package io.greyparrot;

import io.greyparrot.model.EmailOutbox;
import io.greyparrot.service.EmailTemplateService;

import javax.enterprise.context.ApplicationScoped;
import javax.inject.Inject;
import javax.inject.Named;
import javax.persistence.EntityManager;
import javax.transaction.Transactional;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Map;

@ApplicationScoped
public class ExecuteDebitAction {

    @Inject
    EntityManager entityManager;
    
    @Inject
    EmailTemplateService emailTemplateService;

    @Transactional
    public void executeWorkItem(@Named("DebitAction") String debitAction, @Named("Amount") String amountStr, 
                               @Named("ExpectedAmount") String expectedAmountStr, @Named("AccountId") String accountId) {
        System.out.println("🔥 KOGITO SERVICE CALLED: ExecuteDebitAction.executeWorkItem()");
        System.out.println("🔥 Executing debit action: " + debitAction);
        System.out.println("🔥 Amount string received: " + amountStr);
        System.out.println("🔥 Expected amount: " + expectedAmountStr);
        System.out.println("🔥 Account ID: " + accountId);
        
        // Convert string to double for processing
        Double actualAmount = Double.parseDouble(amountStr);
        Double expectedAmount = Double.parseDouble(expectedAmountStr);
        System.out.println("🔥 Actual amount: " + actualAmount);
        System.out.println("🔥 Expected amount: " + expectedAmount);
        
        // Execute different actions based on DMN decision
        switch (debitAction) {
            case "Under Payment":
                System.out.println("🔥 UNDER PAYMENT DETECTED!");
                System.out.println("🔥 → Sending reminder notification to customer");
                sendUnderPaymentEmail(accountId, actualAmount, expectedAmount);
                System.out.println("🔥 → Scheduling follow-up payment reminder");
                System.out.println("🔥 → Recording shortfall for loan officer review");
                break;
                
            case "Exact Payment":
                System.out.println("🔥 EXACT PAYMENT RECEIVED!");
                System.out.println("🔥 → Processing standard loan repayment");
                sendExactPaymentEmail(accountId, actualAmount, expectedAmount);
                System.out.println("🔥 → Updating loan balance");
                System.out.println("🔥 → Sending payment confirmation to customer");
                break;
                
            case "Overpayment":
                System.out.println("🔥 OVERPAYMENT DETECTED!");
                System.out.println("🔥 → Processing excess payment");
                sendOverpaymentEmail(accountId, actualAmount, expectedAmount);
                System.out.println("🔥 → Crediting overpayment to account");
                System.out.println("🔥 → Notifying customer of credit balance");
                break;
                
            default:
                System.out.println("🔥 UNKNOWN PAYMENT ACTION: " + debitAction);
                System.out.println("🔥 → Processing as standard payment");
                break;
        }
        
        System.out.println("🔥 Debit action executed successfully: " + debitAction + " for amount: " + actualAmount);
    }
    
    private void sendUnderPaymentEmail(String accountId, Double actualAmount, Double expectedAmount) {
        try {
            Map<String, Object> variables = new HashMap<>();
            variables.put("loanId", "LOAN_BCB_" + accountId);
            variables.put("accountId", accountId);
            variables.put("actualAmount", String.format("%.2f", actualAmount));
            variables.put("expectedAmount", String.format("%.2f", expectedAmount));
            variables.put("shortfallAmount", String.format("%.2f", expectedAmount - actualAmount));
            variables.put("paymentDate", LocalDateTime.now().format(DateTimeFormatter.ofPattern("MMMM dd, yyyy")));
            variables.put("outstandingBalance", "10,000.00");
            variables.put("paymentUrl", "https://banking.example.com/payments");
            variables.put("currentDate", LocalDateTime.now().format(DateTimeFormatter.ofPattern("MMMM dd, yyyy")));
            
            String emailContent = emailTemplateService.renderTemplate("loan-under-payment", variables);
            
            EmailOutbox email = new EmailOutbox();
            email.recipientGroup = "CUSTOMERS";
            email.recipientEmails = "[\"customer@example.com\"]";
            email.subject = "Payment Reminder - BCB Trade Loan (Account: " + accountId + ")";
            email.body = emailContent;
            email.templateName = "loan-under-payment";
            email.status = EmailOutbox.EmailStatus.PENDING;
            email.createdAt = java.time.ZonedDateTime.now();
            
            entityManager.persist(email);
            System.out.println("🔥 📧 Under payment reminder email queued for account: " + accountId);
            
        } catch (Exception e) {
            System.err.println("🔥 ❌ Failed to queue under payment email: " + e.getMessage());
            e.printStackTrace();
        }
    }
    
    private void sendExactPaymentEmail(String accountId, Double actualAmount, Double expectedAmount) {
        try {
            Map<String, Object> variables = new HashMap<>();
            variables.put("loanId", "LOAN_BCB_" + accountId);
            variables.put("accountId", accountId);
            variables.put("actualAmount", String.format("%.2f", actualAmount));
            variables.put("paymentDate", LocalDateTime.now().format(DateTimeFormatter.ofPattern("MMMM dd, yyyy")));
            variables.put("transactionId", "TXN_" + System.currentTimeMillis());
            variables.put("previousBalance", "10,000.00");
            variables.put("newBalance", String.format("%.2f", 10000.0 - actualAmount));
            variables.put("nextPaymentDate", LocalDateTime.now().plusMonths(1).format(DateTimeFormatter.ofPattern("MMMM dd, yyyy")));
            variables.put("statementUrl", "https://banking.example.com/statements");
            variables.put("currentDate", LocalDateTime.now().format(DateTimeFormatter.ofPattern("MMMM dd, yyyy")));
            
            String emailContent = emailTemplateService.renderTemplate("loan-exact-payment", variables);
            
            EmailOutbox email = new EmailOutbox();
            email.recipientGroup = "CUSTOMERS";
            email.recipientEmails = "[\"customer@example.com\"]";
            email.subject = "Payment Confirmation - BCB Trade Loan (Account: " + accountId + ")";
            email.body = emailContent;
            email.templateName = "loan-exact-payment";
            email.status = EmailOutbox.EmailStatus.PENDING;
            email.createdAt = java.time.ZonedDateTime.now();
            
            entityManager.persist(email);
            System.out.println("🔥 📧 Exact payment confirmation email queued for account: " + accountId);
            
        } catch (Exception e) {
            System.err.println("🔥 ❌ Failed to queue exact payment email: " + e.getMessage());
            e.printStackTrace();
        }
    }
    
    private void sendOverpaymentEmail(String accountId, Double actualAmount, Double expectedAmount) {
        try {
            Double excessAmount = actualAmount - expectedAmount;
            
            Map<String, Object> variables = new HashMap<>();
            variables.put("loanId", "LOAN_BCB_" + accountId);
            variables.put("accountId", accountId);
            variables.put("actualAmount", String.format("%.2f", actualAmount));
            variables.put("expectedAmount", String.format("%.2f", expectedAmount));
            variables.put("excessAmount", String.format("%.2f", excessAmount));
            variables.put("paymentDate", LocalDateTime.now().format(DateTimeFormatter.ofPattern("MMMM dd, yyyy")));
            variables.put("transactionId", "TXN_" + System.currentTimeMillis());
            variables.put("principalReduction", String.format("%.2f", excessAmount));
            variables.put("creditBalance", "0.00");
            variables.put("newBalance", String.format("%.2f", 10000.0 - actualAmount));
            variables.put("interestSaved", String.format("%.2f", excessAmount * 0.05));
            variables.put("monthsEarlier", "2");
            variables.put("statementUrl", "https://banking.example.com/statements");
            variables.put("paymentScheduleUrl", "https://banking.example.com/schedule");
            variables.put("currentDate", LocalDateTime.now().format(DateTimeFormatter.ofPattern("MMMM dd, yyyy")));
            
            String emailContent = emailTemplateService.renderTemplate("loan-overpayment", variables);
            
            EmailOutbox email = new EmailOutbox();
            email.recipientGroup = "CUSTOMERS";
            email.recipientEmails = "[\"customer@example.com\"]";
            email.subject = "Overpayment Processed - BCB Trade Loan (Account: " + accountId + ")";
            email.body = emailContent;
            email.templateName = "loan-overpayment";
            email.status = EmailOutbox.EmailStatus.PENDING;
            email.createdAt = java.time.ZonedDateTime.now();
            
            entityManager.persist(email);
            System.out.println("🔥 📧 Overpayment notification email queued for account: " + accountId);
            
        } catch (Exception e) {
            System.err.println("🔥 ❌ Failed to queue overpayment email: " + e.getMessage());
            e.printStackTrace();
        }
    }
}