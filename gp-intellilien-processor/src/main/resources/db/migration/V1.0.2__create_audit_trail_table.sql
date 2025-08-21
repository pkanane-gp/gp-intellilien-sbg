-- Create audit_trail table for tracking all system events
CREATE TABLE audit_trail (
    id BIGSERIAL PRIMARY KEY,
    event_type VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    entity_type VARCHAR(100),
    entity_id BIGINT,
    status VARCHAR(20) NOT NULL,
    details TEXT,
    user_id VARCHAR(100),
    user_email VARCHAR(255),
    ip_address VARCHAR(45),
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Add indexes for better query performance
CREATE INDEX idx_audit_trail_event_type ON audit_trail(event_type);
CREATE INDEX idx_audit_trail_entity ON audit_trail(entity_type, entity_id);
CREATE INDEX idx_audit_trail_timestamp ON audit_trail(timestamp);
CREATE INDEX idx_audit_trail_user_id ON audit_trail(user_id);
CREATE INDEX idx_audit_trail_status ON audit_trail(status);

-- Add comments for documentation
COMMENT ON TABLE audit_trail IS 'Comprehensive audit trail for all system events and user actions';
COMMENT ON COLUMN audit_trail.event_type IS 'Type of event (e.g., ACCOUNT_MONITORING_CONFIGURED, LOAN_STATUS_UPDATED)';
COMMENT ON COLUMN audit_trail.description IS 'Human-readable description of the event';
COMMENT ON COLUMN audit_trail.entity_type IS 'Type of entity affected (e.g., AccountMonitoring, MonitoringRecord)';
COMMENT ON COLUMN audit_trail.entity_id IS 'ID of the affected entity';
COMMENT ON COLUMN audit_trail.status IS 'Event status (SUCCESS, FAILED, PENDING)';
COMMENT ON COLUMN audit_trail.details IS 'JSON object with additional event details';