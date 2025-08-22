-- Migration to change loan_monitoring_records UUID columns to VARCHAR
-- This aligns the database schema with the updated entity model

-- Change source_loan_id from UUID to VARCHAR(255)
ALTER TABLE loan_monitoring_records 
ALTER COLUMN source_loan_id TYPE VARCHAR(255) USING source_loan_id::TEXT;

-- Change source_account_id from UUID to VARCHAR(255)  
ALTER TABLE loan_monitoring_records
ALTER COLUMN source_account_id TYPE VARCHAR(255) USING source_account_id::TEXT;