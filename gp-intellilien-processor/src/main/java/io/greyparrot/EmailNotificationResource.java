package io.greyparrot;

import io.greyparrot.model.EmailOutbox;

import javax.ws.rs.*;
import javax.ws.rs.core.MediaType;
import javax.ws.rs.core.Response;
import java.time.ZonedDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Path("/email-notifications")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class EmailNotificationResource {

    @GET
    public Response getEmailNotifications(
            @QueryParam("page") @DefaultValue("1") int page,
            @QueryParam("limit") @DefaultValue("50") int limit,
            @QueryParam("search") String search,
            @QueryParam("status") String status,
            @QueryParam("recipient_group") String recipientGroup,
            @QueryParam("date_from") String dateFrom,
            @QueryParam("date_to") String dateTo) {

        // Build query conditions
        StringBuilder queryBuilder = new StringBuilder("1=1");
        Map<String, Object> parameters = new HashMap<>();

        if (search != null && !search.trim().isEmpty()) {
            queryBuilder.append(" AND (subject LIKE :search OR recipientEmails LIKE :search)");
            parameters.put("search", "%" + search + "%");
        }

        if (status != null && !status.trim().isEmpty()) {
            queryBuilder.append(" AND status = :status");
            parameters.put("status", EmailOutbox.EmailStatus.valueOf(status.toUpperCase()));
        }

        if (recipientGroup != null && !recipientGroup.trim().isEmpty()) {
            queryBuilder.append(" AND recipientGroup = :recipientGroup");
            parameters.put("recipientGroup", recipientGroup);
        }

        if (dateFrom != null && !dateFrom.trim().isEmpty()) {
            queryBuilder.append(" AND createdAt >= :dateFrom");
            parameters.put("dateFrom", ZonedDateTime.parse(dateFrom));
        }

        if (dateTo != null && !dateTo.trim().isEmpty()) {
            queryBuilder.append(" AND createdAt <= :dateTo");
            parameters.put("dateTo", ZonedDateTime.parse(dateTo));
        }

        // Get total count
        long totalCount = EmailOutbox.count(queryBuilder.toString(), parameters);

        // Calculate pagination
        int totalPages = (int) Math.ceil((double) totalCount / limit);

        // Get paginated results
        List<EmailOutbox> notifications = EmailOutbox.find(queryBuilder.toString() + " ORDER BY createdAt DESC", parameters)
                .page(page - 1, limit)
                .list();

        // Build response
        Map<String, Object> response = new HashMap<>();
        response.put("notifications", notifications);

        Map<String, Object> pagination = new HashMap<>();
        pagination.put("page", page);
        pagination.put("limit", limit);
        pagination.put("total", totalCount);
        pagination.put("pages", totalPages);
        response.put("pagination", pagination);

        return Response.ok(response).build();
    }

    @GET
    @Path("/{id}")
    public Response getEmailNotificationById(@PathParam("id") Long id) {
        EmailOutbox notification = EmailOutbox.findById(id);
        if (notification == null) {
            return Response.status(Response.Status.NOT_FOUND)
                    .entity(Map.of("error", "Email notification not found"))
                    .build();
        }
        return Response.ok(notification).build();
    }

    @POST
    @Path("/{id}/retry")
    public Response retryEmailNotification(@PathParam("id") Long id) {
        EmailOutbox notification = EmailOutbox.findById(id);
        if (notification == null) {
            return Response.status(Response.Status.NOT_FOUND)
                    .entity(Map.of("error", "Email notification not found"))
                    .build();
        }

        if (notification.status != EmailOutbox.EmailStatus.FAILED) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Map.of("error", "Only failed notifications can be retried"))
                    .build();
        }

        if (notification.retryCount >= notification.maxRetries) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Map.of("error", "Maximum retry attempts exceeded"))
                    .build();
        }

        // Reset status to PENDING for the background processor to pick up
        notification.status = EmailOutbox.EmailStatus.PENDING;
        notification.errorMessage = null;
        notification.persist();

        return Response.ok(Map.of(
                "success", true,
                "message", "Email notification queued for retry"
        )).build();
    }

    @GET
    @Path("/stats")
    public Response getEmailNotificationStats() {
        Map<String, Long> stats = new HashMap<>();
        
        stats.put("total", EmailOutbox.count());
        stats.put("pending", EmailOutbox.count("status", EmailOutbox.EmailStatus.PENDING));
        stats.put("processing", EmailOutbox.count("status", EmailOutbox.EmailStatus.PROCESSING));
        stats.put("sent", EmailOutbox.count("status", EmailOutbox.EmailStatus.SENT));
        stats.put("failed", EmailOutbox.count("status", EmailOutbox.EmailStatus.FAILED));
        stats.put("cancelled", EmailOutbox.count("status", EmailOutbox.EmailStatus.CANCELLED));

        return Response.ok(stats).build();
    }
}