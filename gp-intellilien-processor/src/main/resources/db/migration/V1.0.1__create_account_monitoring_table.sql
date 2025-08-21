-- Create account monitoring table for storing bank account numbers to monitor per loan
CREATE TABLE account_monitoring (
    id BIGSERIAL PRIMARY KEY,
    monitoring_record_id BIGINT NOT NULL,
    account_number VARCHAR(255) NOT NULL,
    account_type VARCHAR(50) DEFAULT 'BANK_ACCOUNT',
    description VARCHAR(500),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) DEFAULT 'system',
    
    -- Foreign key constraint to loan_monitoring_records table
    CONSTRAINT fk_account_monitoring_record 
        FOREIGN KEY (monitoring_record_id) 
        REFERENCES loan_monitoring_records(id) 
        ON DELETE CASCADE,
    
    -- Unique constraint to prevent duplicate account numbers per monitoring record
    CONSTRAINT uq_monitoring_record_account 
        UNIQUE (monitoring_record_id, account_number)
);

-- Add index for better query performance
CREATE INDEX idx_account_monitoring_record_id ON account_monitoring(monitoring_record_id);
CREATE INDEX idx_account_monitoring_account_number ON account_monitoring(account_number);
CREATE INDEX idx_account_monitoring_active ON account_monitoring(is_active);

-- Add comments for documentation
COMMENT ON TABLE account_monitoring IS 'Stores bank account numbers to monitor for each loan monitoring record';
COMMENT ON COLUMN account_monitoring.monitoring_record_id IS 'Reference to the monitoring record this account belongs to';
COMMENT ON COLUMN account_monitoring.account_number IS 'Bank account number to monitor';
COMMENT ON COLUMN account_monitoring.account_type IS 'Type of account (BANK_ACCOUNT, SAVINGS, CURRENT, etc.)';
COMMENT ON COLUMN account_monitoring.description IS 'Optional description or notes about this account';
COMMENT ON COLUMN account_monitoring.is_active IS 'Whether this account is actively being monitored';