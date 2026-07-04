package io.greyparrot.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public class TransactionWebhookPayload {

    public String type;
    public String table;
    
    public Transaction record; 
    
    public String schema;

    @JsonProperty("old_record")
    public Transaction oldRecord;
}