# GP Intellilien - BCB Trade Loan Monitoring System

A comprehensive loan monitoring system built with Quarkus BPMN engine and Angular frontend, featuring automated email notifications using the outbox pattern.

## 🏗️ Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│  Angular UI     │    │   Quarkus API    │    │   PostgreSQL    │
│  (Port 4200)    │◄──►│   (Port 8080)    │◄──►│   (Port 5432)   │
│                 │    │                  │    │                 │
│ • Dashboard     │    │ • BPMN Engine    │    │ • Monitoring    │
│ • Audit Trails  │    │ • Email Outbox   │    │ • Email Queue   │
│ • Email Queue   │    │ • REST APIs      │    │ • Audit Logs    │
│ • Loan Monitor  │    │ • Kogito Data    │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Java 17+
- Node.js 18+
- PostgreSQL 12+
- Docker (optional, for containerized PostgreSQL)

### 1. Database Setup

#### Option A: Local PostgreSQL
```sql
-- Connect to PostgreSQL as superuser
CREATE DATABASE gp_intellilien_db;
CREATE USER gp_user WITH PASSWORD 'admin4sure';
GRANT ALL PRIVILEGES ON DATABASE gp_intellilien_db TO gp_user;

-- Connect to gp_intellilien_db as gp_user
\c gp_intellilien_db gp_user

-- Tables will be auto-created by Quarkus on first run
```

#### Option B: Docker PostgreSQL
```bash
docker run --name gp-postgres \
  -e POSTGRES_DB=gp_intellilien_db \
  -e POSTGRES_USER=gp_user \
  -e POSTGRES_PASSWORD=admin4sure \
  -p 5432:5432 \
  -d postgres:13
```

### 2. Start Development Environment

```bash
# Make the script executable
chmod +x start-dev.sh

# Start all services
./start-dev.sh
```

This will start:
- **Backend API**: http://localhost:8080
- **Frontend UI**: http://localhost:4200  
- **Kogito Data Index**: http://localhost:8180

## 📋 Features

### ✅ Core Features
- **BPMN Workflow Engine** - Processes BCB Trade Loan events
- **Email Notification System** - Reliable outbox pattern implementation
- **Audit Trail System** - Complete activity logging
- **Real-time Monitoring** - Live process and notification tracking
- **Filtering & Search** - Advanced filtering across all views
- **Responsive UI** - Modern Angular interface

### 🔄 Process Flow
1. **Webhook Event** → BCB Trade Loan received
2. **BPMN Process** → Validates and processes loan
3. **Monitoring Record** → Creates database record
4. **Email Queue** → Queues notification (transactional)
5. **Background Processor** → Sends email every 30s
6. **Audit Trail** → Logs all activities

## 🧪 Testing

### Test Webhook Payloads

#### Valid BCB Trade Loan
```json
{
  "table": "loans",
  "type": "INSERT",
  "record": {
    "loan_id": "12345678-1234-1234-1234-123456789abc",
    "account_id": "87654321-4321-4321-4321-cba987654321",
    "loan_amount": 500000.00,
    "interest_rate": 4.75,
    "start_date": "2025-08-16",
    "end_date": "2026-08-16",
    "repayment_frequency": "MONTHLY",
    "outstanding_balance": 500000.00,
    "status": "APPROVED",
    "loan_type": "BCB_TRADE_LOAN"
  }
}
```

#### Non-BCB Loan (Will be ignored)
```json
{
  "table": "loans",
  "type": "INSERT",
  "record": {
    "loan_id": "11111111-1111-1111-1111-111111111111",
    "account_id": "22222222-2222-2222-2222-222222222222",
    "loan_amount": 100000.00,
    "interest_rate": 5.25,
    "start_date": "2025-08-16",
    "end_date": "2026-08-16",
    "repayment_frequency": "MONTHLY",
    "outstanding_balance": 100000.00,
    "status": "APPROVED",
    "loan_type": "PERSONAL_LOAN"
  }
}
```

### Send Test Events
```bash
# Send BCB Trade Loan (will trigger process)
curl -X POST http://localhost:8080/webhooks/loans \
  -H "Content-Type: application/json" \
  -d @test-payloads/bcb-trade-loan.json

# Send Personal Loan (will be ignored)
curl -X POST http://localhost:8080/webhooks/loans \
  -H "Content-Type: application/json" \
  -d @test-payloads/personal-loan.json
```

### API Endpoints

#### Process Webhook
```bash
POST /webhooks/loans
Content-Type: application/json
```

#### Email Notifications
```bash
# List notifications
GET /email-notifications?page=1&limit=50&status=SENT

# Get notification stats
GET /email-notifications/stats

# Retry failed notification
POST /email-notifications/{id}/retry
```

#### Audit Trails
```bash
# List audit events
GET /audit-trails?page=1&limit=50&event_type=MONITORING_RECORD_CREATED

# Get audit stats
GET /audit-trails/stats
```

## 🗄️ Database Schema

### Main Tables
```sql
-- Auto-created by Quarkus/Hibernate
CREATE TABLE loan_monitoring_records (
    id BIGSERIAL PRIMARY KEY,
    source_loan_id UUID NOT NULL,
    source_account_id UUID NOT NULL,
    loan_amount DECIMAL(19,4) NOT NULL,
    interest_rate DECIMAL(5,4) NOT NULL,
    repayment_frequency VARCHAR(255),
    loan_start_date DATE,
    loan_end_date DATE,
    workflow_status VARCHAR(255) NOT NULL,
    workflow_last_update TIMESTAMPTZ,
    processing_notes TEXT,
    created_at TIMESTAMPTZ
);

CREATE TABLE email_outbox (
    id BIGSERIAL PRIMARY KEY,
    recipient_group VARCHAR(255) NOT NULL,
    recipient_emails TEXT,
    subject VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    template_name VARCHAR(255),
    template_variables TEXT,
    status VARCHAR(255) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL,
    scheduled_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    error_message TEXT,
    related_entity_type VARCHAR(255),
    related_entity_id BIGINT
);
```

### Indexes (Recommended)
```sql
-- Performance indexes
CREATE INDEX idx_email_outbox_status ON email_outbox(status);
CREATE INDEX idx_email_outbox_created_at ON email_outbox(created_at);
CREATE INDEX idx_monitoring_records_created_at ON loan_monitoring_records(created_at);
CREATE INDEX idx_monitoring_records_workflow_status ON loan_monitoring_records(workflow_status);
```

## ⚙️ Configuration

### Environment Variables

#### SMTP Configuration
```bash
# Required for email sending
export SMTP_HOST=smtp.gmail.com
export SMTP_PORT=587
export SMTP_USERNAME=your-email@gmail.com
export SMTP_PASSWORD=your-app-password
export SMTP_FROM=noreply@yourcompany.com
```

#### Email Processing
```bash
# Optional - defaults provided
export EMAIL_OUTBOX_ENABLED=true
export EMAIL_OUTBOX_INTERVAL=30s
export EMAIL_OUTBOX_BATCH_SIZE=10
export LOAN_MONITORING_EMAIL_GROUP=team@yourcompany.com
```

#### Database
```bash
# If different from defaults
export DB_HOST=localhost
export DB_PORT=5432
export DB_NAME=gp_intellilien_db
export DB_USER=gp_user
export DB_PASSWORD=admin4sure
```

## 🔧 Development

### Project Structure
```
GP_Intellilien_SBG/
├── gp-intellilien-processor/          # Quarkus Backend
│   ├── src/main/java/io/greyparrot/
│   │   ├── *.java                     # REST Resources
│   │   ├── model/                     # JPA Entities
│   │   ├── service/                   # Business Logic
│   │   └── dto/                       # Data Transfer Objects
│   ├── src/main/resources/
│   │   ├── application.properties     # Configuration
│   │   ├── loan_monitoring_process.bpmn
│   │   └── db/migration/              # Flyway migrations
│   └── pom.xml
└── gp-intellilien-service/
    └── intellilien-web/               # Angular Frontend
        ├── src/app/
        │   ├── components/            # UI Components
        │   ├── services/              # HTTP Services
        │   └── shared/                # Shared Resources
        └── package.json
```

### Adding Database Migrations

Quarkus supports Flyway migrations. Add to `pom.xml`:

```xml
<dependency>
    <groupId>io.quarkus</groupId>
    <artifactId>quarkus-flyway</artifactId>
</dependency>
```

Then add to `application.properties`:
```properties
# Flyway configuration
quarkus.flyway.migrate-at-start=true
quarkus.flyway.baseline-on-migrate=true
```

Create migration files in `src/main/resources/db/migration/`:
```sql
-- V1.0.0__initial_schema.sql
-- V1.0.1__add_indexes.sql
-- V1.1.0__add_audit_tables.sql
```

### Running Tests
```bash
# Backend tests
cd gp-intellilien-processor
./mvnw test

# Frontend tests  
cd gp-intellilien-service/intellilien-web
npm test
```

### Building for Production
```bash
# Backend
cd gp-intellilien-processor
./mvnw clean package

# Frontend
cd gp-intellilien-service/intellilien-web
npm run build
```

## 🚨 Troubleshooting

### Common Issues

#### Database Connection
```bash
# Check PostgreSQL is running
sudo systemctl status postgresql
# or
docker ps | grep postgres

# Test connection
psql -h localhost -U gp_user -d gp_intellilien_db
```

#### CORS Errors
- Ensure frontend URL is in `quarkus.http.cors.origins`
- Check browser developer console for specific errors

#### Email Not Sending
```bash
# Check SMTP configuration
curl http://localhost:8080/email-notifications/stats

# Check processor logs
tail -f logs/application.log | grep EmailOutboxProcessor
```

#### Process Not Triggering
- Verify loan has `"loan_type": "BCB_TRADE_LOAN"`
- Check BPMN process logs in console
- Ensure UUIDs are properly formatted

### Logs
```bash
# Backend logs (console output)
# Check the Quarkus dev terminal

# Email processor activity
grep "EmailOutboxProcessor" logs/*

# BPMN workflow execution
grep "DevModeWorkflowLogger" logs/*
```

## 📚 API Documentation

### Swagger UI
Available at: http://localhost:8080/q/swagger-ui

### Kogito Data Index
GraphQL Playground: http://localhost:8180/graphql

### Health Checks
- Backend: http://localhost:8080/q/health
- Data Index: http://localhost:8180/q/health

## 🔐 Security Notes

- Default credentials are for development only
- Configure proper SMTP authentication for production
- Use environment variables for sensitive data
- Implement proper authentication/authorization for production use

## 📝 License

This project is for internal use at Grey Parrot.