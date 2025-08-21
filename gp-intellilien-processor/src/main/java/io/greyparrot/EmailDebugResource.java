package io.greyparrot;

import io.greyparrot.service.EmailOutboxProcessor;
import io.quarkus.mailer.Mail;
import io.quarkus.mailer.Mailer;
import org.jboss.logging.Logger;

import javax.inject.Inject;
import javax.ws.rs.GET;
import javax.ws.rs.POST;
import javax.ws.rs.Path;
import javax.ws.rs.PathParam;
import javax.ws.rs.Produces;
import javax.ws.rs.core.MediaType;
import javax.ws.rs.core.Response;
import java.time.ZonedDateTime;
import java.util.HashMap;
import java.util.Map;

@Path("/debug/email")
public class EmailDebugResource {
    
    private static final Logger LOGGER = Logger.getLogger(EmailDebugResource.class);
    
    @Inject
    EmailOutboxProcessor emailOutboxProcessor;
    
    @Inject
    Mailer mailer;
    
    @GET
    @Path("/status")
    @Produces(MediaType.APPLICATION_JSON)
    public Response getProcessorStatus() {
        Map<String, Object> status = new HashMap<>();
        status.put("timestamp", ZonedDateTime.now().toString());
        status.put("processorStatus", emailOutboxProcessor.getProcessorStatus());
        
        LOGGER.info("Email processor status requested at: " + ZonedDateTime.now());
        
        return Response.ok(status).build();
    }
    
    @POST
    @Path("/process-pending")
    @Produces(MediaType.APPLICATION_JSON)
    public Response processPendingEmails() {
        try {
            LOGGER.info("Manual trigger: Processing pending emails at: " + ZonedDateTime.now());
            emailOutboxProcessor.processPendingEmails();
            
            Map<String, Object> result = new HashMap<>();
            result.put("success", true);
            result.put("message", "Pending emails processed successfully");
            result.put("timestamp", ZonedDateTime.now().toString());
            
            return Response.ok(result).build();
        } catch (Exception e) {
            LOGGER.error("Failed to process pending emails manually", e);
            
            Map<String, Object> error = new HashMap<>();
            error.put("success", false);
            error.put("error", e.getMessage());
            error.put("timestamp", ZonedDateTime.now().toString());
            
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR).entity(error).build();
        }
    }
    
    @POST
    @Path("/process/{id}")
    @Produces(MediaType.APPLICATION_JSON)
    public Response processEmailById(@PathParam("id") Long id) {
        try {
            LOGGER.info("Manual trigger: Processing email ID " + id + " at: " + ZonedDateTime.now());
            emailOutboxProcessor.processEmailById(id);
            
            Map<String, Object> result = new HashMap<>();
            result.put("success", true);
            result.put("message", "Email ID " + id + " processed successfully");
            result.put("timestamp", ZonedDateTime.now().toString());
            
            return Response.ok(result).build();
        } catch (Exception e) {
            LOGGER.error("Failed to process email ID " + id + " manually", e);
            
            Map<String, Object> error = new HashMap<>();
            error.put("success", false);
            error.put("error", e.getMessage());
            error.put("timestamp", ZonedDateTime.now().toString());
            
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR).entity(error).build();
        }
    }
    
    @POST
    @Path("/test-direct")
    @Produces(MediaType.APPLICATION_JSON)
    public Response testDirectEmail() {
        try {
            LOGGER.info("Testing direct email send to mailpit at: " + ZonedDateTime.now());
            
            Mail mail = Mail.withText("test@example.com", 
                                    "Direct SMTP Test from Quarkus",
                                    "This is a direct test email sent via Quarkus Mailer to verify SMTP connection with mailpit.\n\nTimestamp: " + ZonedDateTime.now());
            
            mailer.send(mail);
            
            Map<String, Object> result = new HashMap<>();
            result.put("success", true);
            result.put("message", "Direct email sent successfully");
            result.put("timestamp", ZonedDateTime.now().toString());
            
            LOGGER.info("Direct email sent successfully at: " + ZonedDateTime.now());
            return Response.ok(result).build();
            
        } catch (Exception e) {
            LOGGER.error("Failed to send direct email", e);
            
            Map<String, Object> error = new HashMap<>();
            error.put("success", false);
            error.put("error", e.getMessage());
            error.put("stackTrace", e.getClass().getSimpleName());
            error.put("timestamp", ZonedDateTime.now().toString());
            
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR).entity(error).build();
        }
    }
}