-- Migration to create transaction_monitoring_records table
-- This table stores transaction data received from webhooks for monitoring and processing

CREATE TABLE transaction_monitoring_records (
    id BIGSERIAL PRIMARY KEY,
    source_transaction_id VARCHAR(255) NOT NULL,
    source_account_id VARCHAR(255) NOT NULL,
    debit_account_id VARCHAR(255),
    credit_account_id VARCHAR(255),
    amount DECIMAL(19,4) NOT NULL,
    currency VARCHAR(10) NOT NULL,
    status VARCHAR(50) NOT NULL,
    reference VARCHAR(255),
    description TEXT,
    transaction_date TIMESTAMPTZ NOT NULL,
    transaction_type VARCHAR(50) NOT NULL,
    workflow_status VARCHAR(50) NOT NULL DEFAULT 'RECEIVED',
    workflow_last_update TIMESTAMPTZ,
    processing_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX idx_transaction_monitoring_source_transaction_id ON transaction_monitoring_records(source_transaction_id);
CREATE INDEX idx_transaction_monitoring_source_account_id ON transaction_monitoring_records(source_account_id);
CREATE INDEX idx_transaction_monitoring_workflow_status ON transaction_monitoring_records(workflow_status);
CREATE INDEX idx_transaction_monitoring_created_at ON transaction_monitoring_records(created_at);