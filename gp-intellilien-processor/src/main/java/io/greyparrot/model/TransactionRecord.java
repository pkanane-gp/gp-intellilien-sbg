package io.greyparrot.model;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.Table;
import java.math.BigDecimal;
import java.time.ZonedDateTime;

@Entity
@Table(name = "transaction_monitoring_records")
public class TransactionRecord extends PanacheEntity {

    @Column(name = "source_transaction_id", nullable = false)
    public String sourceTransactionId;

    @Column(name = "source_account_id", nullable = false)
    public String sourceAccountId;

    @Column(name = "debit_account_id")
    public String debitAccountId;

    @Column(name = "credit_account_id")
    public String creditAccountId;

    @Column(name = "amount", nullable = false)
    public BigDecimal amount;

    @Column(name = "currency", nullable = false)
    public String currency;

    @Column(name = "status", nullable = false)
    public String status;

    @Column(name = "reference")
    public String reference;

    @Column(name = "description")
    public String description;

    @Column(name = "transaction_date", nullable = false)
    public ZonedDateTime transactionDate;

    @Column(name = "transaction_type", nullable = false)
    public String transactionType;

    @Column(name = "workflow_status", nullable = false)
    public String workflowStatus;

    @Column(name = "workflow_last_update")
    public ZonedDateTime workflowLastUpdate;

    public String processingNotes;

    @Column(name = "created_at")
    public ZonedDateTime createdAt;
}