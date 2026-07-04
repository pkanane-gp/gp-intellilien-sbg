package io.greyparrot;

import io.greyparrot.dto.Loan;
import io.greyparrot.dto.Transaction;
import io.greyparrot.dto.WebhookPayload;
import io.greyparrot.dto.TransactionWebhookPayload;

import org.kie.kogito.Model;
import org.kie.kogito.process.Process;
import org.kie.kogito.process.ProcessInstance;
import org.kie.kogito.process.Processes;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import javax.inject.Inject;
import javax.ws.rs.Consumes;
import javax.ws.rs.POST;
import javax.ws.rs.Path;
import javax.ws.rs.Produces;
import javax.ws.rs.core.MediaType;
import java.util.HashMap;
import java.util.Map;

@Path("/webhooks")
public class WebhookResource {

    private static final Logger LOGGER = LoggerFactory.getLogger(WebhookResource.class);

    @Inject
    Processes processes;

    @POST
    @Path("/loans")
    @Consumes(MediaType.APPLICATION_JSON)
    @Produces(MediaType.TEXT_PLAIN)
    public String handleLoanWebhook(WebhookPayload payload) {
        LOGGER.info("Received webhook for table '{}' of type '{}'", payload.table, payload.type);

        // 1. We only care about new loan insertions
        if ("INSERT".equals(payload.type) && payload.record != null) {

            // 2. Extract the nested 'record' object, which is our Loan data
            Loan loanData = payload.record;

            // 3. Find the Kogito process by its ID

            Process<? extends Model> loanProcess = processes.processById("loan_monitoring_process");

            // 4. Prepare the data map for the process
            Map<String, Object> params = new HashMap<>();
            params.put("loan", loanData);

            // 5. Create a model and start the process instance
            Model model = loanProcess.createModel();
            model.fromMap(params);

            // 6. The ProcessInstance should also use a wildcard
            ProcessInstance<?> instance = loanProcess.createInstance(model);
            instance.start();

            String instanceId = instance.id();
            LOGGER.info("Successfully started process instance {} for loan {}", instanceId, loanData.getLoanId());

            return "Process started with ID: " + instanceId;
        }

        LOGGER.warn("Webhook received but not processed (type was not INSERT or record was null)");
        return "Webhook event ignored.";
    }

    @POST
    @Path("/transactions")
    @Consumes(MediaType.APPLICATION_JSON)
    @Produces(MediaType.TEXT_PLAIN)
    public String handleTransactionWebhook(TransactionWebhookPayload payload) {
        LOGGER.info("Received transaction webhook for table '{}' of type '{}'", payload.table, payload.type);

        if ("INSERT".equals(payload.type) && payload.record != null) {
            Transaction transactionData = payload.record;

            Process<? extends Model> transactionProcess = processes.processById("loan_recovery_process");

            Map<String, Object> params = new HashMap<>();
            params.put("transaction", transactionData);
            // Deposits credit the monitored account; fall back to account_id if no credit leg
            String monitoredAccountId = transactionData.getCreditAccountId() != null
                ? transactionData.getCreditAccountId() : transactionData.getAccountId();
            params.put("accountId", monitoredAccountId);
            params.put("amount", transactionData.getAmount() != null
                ? transactionData.getAmount().doubleValue() : 0.0);

            Model model = transactionProcess.createModel();
            model.fromMap(params);

            ProcessInstance<?> instance = transactionProcess.createInstance(model);
            instance.start();

            String instanceId = instance.id();
            LOGGER.info("Successfully started transaction process instance {} for transaction {}", 
                instanceId, transactionData.getTransactionId());

            return "Transaction process started with ID: " + instanceId;
        }

        LOGGER.warn("Transaction webhook received but not processed (type was not INSERT or record was null)");
        return "Transaction webhook event ignored.";
    }
}