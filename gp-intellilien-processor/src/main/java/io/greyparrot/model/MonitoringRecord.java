package io.greyparrot.model;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
// Use the 'javax' package for all persistence annotations
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZonedDateTime;
@Entity
@Table(name = "loan_monitoring_records")
public class MonitoringRecord extends PanacheEntity {
    
    @Column(name = "source_loan_id", nullable = false)
    public String sourceLoanId;
    
    @Column(name = "source_account_id", nullable = false)
    public String sourceAccountId;

    @Column(name = "loan_amount", nullable = false)
    public BigDecimal loanAmount;

    @Column(name = "interest_rate", nullable = false)
    public BigDecimal interestRate;
    
    public String repaymentFrequency;
    
    public LocalDate loanStartDate;
    
    public LocalDate loanEndDate;

    @Column(name = "workflow_status", nullable = false)
    public String workflowStatus;

    @Column(name = "workflow_last_update")
    public ZonedDateTime workflowLastUpdate;

    public String processingNotes;

    @Column(name = "created_at")
    public ZonedDateTime createdAt;
}