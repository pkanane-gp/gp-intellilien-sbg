package io.greyparrot.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

// This class represents the entire JSON object sent by Supabase
public class WebhookPayload {

    public String type;
    public String table;
    
    // This field holds the actual Loan object
    public Loan record; 
    
    public String schema;

    @JsonProperty("old_record")
    public Loan oldRecord;
}