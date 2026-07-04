package io.greyparrot;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.eclipse.microprofile.config.inject.ConfigProperty;

import javax.enterprise.context.ApplicationScoped;
import javax.inject.Inject;
import javax.inject.Named;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@ApplicationScoped
public class FetchLoanDetails {

    @Inject
    ObjectMapper objectMapper;

    @ConfigProperty(name = "loan.service.base-url", defaultValue = "http://localhost:4321/functions/v1/corebanking")
    String loanServiceBaseUrl;

    @ConfigProperty(name = "loan.service.api-key", defaultValue = "")
    String loanServiceApiKey;

    public Double executeWorkItem(@Named("AccountId") String accountId) {
        System.out.println("🔥 KOGITO SERVICE CALLED: FetchLoanDetails.executeWorkItem()");
        System.out.println("🔥 Fetching loan details for account ID: " + accountId);
        
        try {
            // Get loans for this account using POST with filters
            String loansUrl = loanServiceBaseUrl + "/loans";
            String requestBody = String.format(
                "{\"account_id\":\"%s\",\"loan_type\":\"BCB_TRADE_LOAN\",\"status\":\"Active\"}", 
                accountId
            );
            System.out.println("🔥 Calling loan service: " + loansUrl);
            System.out.println("🔥 Request body: " + requestBody);
            
            HttpClient client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
                
            HttpRequest.Builder requestBuilder = HttpRequest.newBuilder()
                .uri(URI.create(loansUrl))
                .header("Content-Type", "application/json")
                .header("Accept", "application/json")
                .timeout(Duration.ofSeconds(30))
                .POST(HttpRequest.BodyPublishers.ofString(requestBody));

            // Supabase Edge Functions require both headers unless deployed with --no-verify-jwt
            if (loanServiceApiKey != null && !loanServiceApiKey.isBlank()) {
                requestBuilder.header("apikey", loanServiceApiKey);
                requestBuilder.header("Authorization", "Bearer " + loanServiceApiKey);
            }

            HttpRequest request = requestBuilder.build();
                
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            
            if (response.statusCode() == 200) {
                JsonNode jsonResponse = objectMapper.readTree(response.body());
                JsonNode data = jsonResponse.get("data");
                
                if (data != null && data.isArray() && data.size() > 0) {
                    // Get the first active BCB Trade Loan
                    JsonNode firstLoan = data.get(0);
                    Double outstandingBalance = firstLoan.get("outstanding_balance").asDouble();
                    String loanId = firstLoan.get("loan_id").asText();
                    
                    System.out.println("🔥 Found loan ID: " + loanId);
                    System.out.println("🔥 Outstanding balance: " + outstandingBalance);
                    
                    return outstandingBalance;
                } else {
                    System.out.println("🔥 No active BCB Trade Loans found for account: " + accountId);
                    return 0.0; // Default if no loan found
                }
            } else {
                System.err.println("🔥 Failed to fetch loans. Status: " + response.statusCode());
                System.err.println("🔥 Response: " + response.body());
                return 0.0; // Default on error
            }
            
        } catch (Exception e) {
            System.err.println("🔥 Error fetching loan details: " + e.getMessage());
            e.printStackTrace();
            return 0.0; // Default on error
        }
    }
}