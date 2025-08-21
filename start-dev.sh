#!/bin/bash

# GP Intellilien Development Environment Startup Script
# This script starts the complete development environment
# Usage: ./start-dev.sh [--restart] [--kill-ports] [--help]

set -e

# Parse command line arguments
RESTART_MODE=false
KILL_PORTS_ONLY=false

for arg in "$@"; do
    case $arg in
        --restart)
            RESTART_MODE=true
            shift
            ;;
        --kill-ports)
            KILL_PORTS_ONLY=true
            shift
            ;;
        --help|-h)
            echo "GP Intellilien Development Environment"
            echo ""
            echo "Usage: $0 [options]"
            echo ""
            echo "Options:"
            echo "  --restart      Kill existing processes and restart services"
            echo "  --kill-ports   Only kill processes on ports 8080 and 4200, then exit"
            echo "  --help, -h     Show this help message"
            echo ""
            exit 0
            ;;
        *)
            echo "Unknown option: $arg"
            echo "Use --help for usage information"
            exit 1
            ;;
    esac
done

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$PROJECT_DIR/gp-intellilien-processor"
FRONTEND_DIR="$PROJECT_DIR/gp-intellilien-service/intellilien-web"

# Default database configuration
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
DB_NAME=${DB_NAME:-gp_intellilien_db}
DB_USER=${DB_USER:-gp_user}
DB_PASSWORD=${DB_PASSWORD:-admin4sure}

echo -e "${BLUE}🚀 GP Intellilien Development Environment${NC}"
echo -e "${BLUE}=====================================\n${NC}"

# Function to check if a command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check if a port is in use
port_in_use() {
    lsof -i :"$1" >/dev/null 2>&1
}

# Function to wait for a service to be ready
wait_for_service() {
    local url=$1
    local service_name=$2
    local max_attempts=30
    local attempt=1
    
    echo -e "${YELLOW}⏳ Waiting for $service_name to be ready...${NC}"
    while [ $attempt -le $max_attempts ]; do
        if curl -s "$url" >/dev/null 2>&1; then
            echo -e "${GREEN}✅ $service_name is ready!${NC}"
            return 0
        fi
        echo -e "${YELLOW}   Attempt $attempt/$max_attempts - waiting...${NC}"
        sleep 2
        attempt=$((attempt + 1))
    done
    
    echo -e "${RED}❌ $service_name failed to start within $((max_attempts * 2)) seconds${NC}"
    return 1
}

# Check prerequisites
echo -e "${BLUE}📋 Checking prerequisites...${NC}"

if ! command_exists java; then
    echo -e "${RED}❌ Java is not installed or not in PATH${NC}"
    echo -e "${YELLOW}   Please install Java 17 or higher${NC}"
    exit 1
fi

JAVA_VERSION=$(java -version 2>&1 | head -n 1 | cut -d'"' -f2 | cut -d'.' -f1)
if [ "$JAVA_VERSION" -lt 17 ]; then
    echo -e "${RED}❌ Java version $JAVA_VERSION detected. Java 17+ required${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Java $JAVA_VERSION detected${NC}"

if ! command_exists node; then
    echo -e "${RED}❌ Node.js is not installed or not in PATH${NC}"
    echo -e "${YELLOW}   Please install Node.js 18 or higher${NC}"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}❌ Node.js version $NODE_VERSION detected. Node.js 18+ required${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Node.js v$(node -v) detected${NC}"

if ! command_exists npm; then
    echo -e "${RED}❌ npm is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✅ npm v$(npm -v) detected${NC}"

# Check if PostgreSQL is accessible
echo -e "\n${BLUE}🗄️  Checking database connection...${NC}"
if command_exists psql; then
    if PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "\q" >/dev/null 2>&1; then
        echo -e "${GREEN}✅ Database connection successful${NC}"
    else
        echo -e "${RED}❌ Cannot connect to database${NC}"
        echo -e "${YELLOW}   Host: $DB_HOST:$DB_PORT${NC}"
        echo -e "${YELLOW}   Database: $DB_NAME${NC}"
        echo -e "${YELLOW}   User: $DB_USER${NC}"
        echo -e "${YELLOW}   Please ensure PostgreSQL is running and configured correctly${NC}"
        echo -e "${YELLOW}   See README.md for database setup instructions${NC}"
        exit 1
    fi
else
    echo -e "${YELLOW}⚠️  psql not found - skipping database connectivity test${NC}"
    echo -e "${YELLOW}   Ensure PostgreSQL is running on $DB_HOST:$DB_PORT${NC}"
fi

# Function to kill processes on a port
kill_port_processes() {
    local port=$1
    local service_name=$2
    
    if port_in_use $port; then
        echo -e "${YELLOW}⚠️  Port $port is in use by $service_name - killing existing processes...${NC}"
        lsof -ti:$port | xargs -r kill -9 2>/dev/null
        sleep 2
        
        if port_in_use $port; then
            echo -e "${RED}❌ Failed to free port $port${NC}"
            exit 1
        else
            echo -e "${GREEN}✅ Port $port freed${NC}"
        fi
    else
        echo -e "${GREEN}✅ Port $port available ($service_name)${NC}"
    fi
}

# Handle kill-ports-only mode
if [ "$KILL_PORTS_ONLY" = true ]; then
    echo -e "${BLUE}🔌 Killing processes on ports 8080 and 4200...${NC}"
    kill_port_processes 8080 "Backend API"
    kill_port_processes 4200 "Frontend"
    echo -e "${GREEN}✅ Ports cleared. Exiting.${NC}"
    exit 0
fi

# Check and free ports if needed (or if in restart mode)
if [ "$RESTART_MODE" = true ]; then
    echo -e "\n${BLUE}🔄 Restart mode: Killing existing processes...${NC}"
else
    echo -e "\n${BLUE}🔌 Checking and freeing ports if needed...${NC}"
fi

kill_port_processes 8080 "Backend API"
kill_port_processes 4200 "Frontend"

# Check directories
echo -e "\n${BLUE}📁 Checking project structure...${NC}"
if [ ! -d "$BACKEND_DIR" ]; then
    echo -e "${RED}❌ Backend directory not found: $BACKEND_DIR${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Backend directory found${NC}"

if [ ! -d "$FRONTEND_DIR" ]; then
    echo -e "${RED}❌ Frontend directory not found: $FRONTEND_DIR${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Frontend directory found${NC}"

# Install frontend dependencies if needed
echo -e "\n${BLUE}📦 Installing dependencies...${NC}"
cd "$FRONTEND_DIR"
if [ ! -d "node_modules" ] || [ ! -f "node_modules/.package-lock.json" ]; then
    echo -e "${YELLOW}📦 Installing frontend dependencies...${NC}"
    npm install
    if [ $? -ne 0 ]; then
        echo -e "${RED}❌ Failed to install frontend dependencies${NC}"
        exit 1
    fi
else
    echo -e "${GREEN}✅ Frontend dependencies already installed${NC}"
fi

# Start backend
echo -e "\n${BLUE}🔧 Starting backend services...${NC}"
cd "$BACKEND_DIR"

echo -e "${YELLOW}🚀 Starting Quarkus backend (this may take a moment for first-time setup)...${NC}"
gnome-terminal --title="GP Intellilien Backend" -- bash -c "
    echo -e '${BLUE}🔧 GP Intellilien Backend - Quarkus Dev Mode${NC}';
    echo -e '${BLUE}============================================${NC}';
    echo -e '${YELLOW}Starting Quarkus with live reload...${NC}';
    echo -e '${YELLOW}Backend API: http://localhost:8080${NC}';
    echo -e '${YELLOW}Kogito Data Index: http://localhost:8180${NC}';
    echo -e '${YELLOW}Swagger UI: http://localhost:8080/q/swagger-ui${NC}';
    echo '';
    ./mvnw quarkus:dev;
    echo '';
    echo -e '${RED}Backend has stopped. Press any key to close...${NC}';
    read -n 1
" 2>/dev/null || {
    # Fallback if gnome-terminal is not available
    echo -e "${YELLOW}⚠️  gnome-terminal not available, starting in background...${NC}"
    nohup ./mvnw quarkus:dev > backend.log 2>&1 &
    BACKEND_PID=$!
    echo -e "${GREEN}✅ Backend started in background (PID: $BACKEND_PID)${NC}"
    echo -e "${YELLOW}   Logs: tail -f $BACKEND_DIR/backend.log${NC}"
}

# Wait for backend to be ready
wait_for_service "http://localhost:8080/q/health" "Backend API"

# Start frontend
echo -e "\n${BLUE}🌐 Starting frontend...${NC}"
cd "$FRONTEND_DIR"

echo -e "${YELLOW}🚀 Starting Angular development server...${NC}"
gnome-terminal --title="GP Intellilien Frontend" -- bash -c "
    echo -e '${BLUE}🌐 GP Intellilien Frontend - Angular Dev Server${NC}';
    echo -e '${BLUE}===============================================${NC}';
    echo -e '${YELLOW}Starting Angular with live reload...${NC}';
    echo -e '${YELLOW}Frontend UI: http://localhost:4200${NC}';
    echo '';
    npm start;
    echo '';
    echo -e '${RED}Frontend has stopped. Press any key to close...${NC}';
    read -n 1
" 2>/dev/null || {
    # Fallback if gnome-terminal is not available
    echo -e "${YELLOW}⚠️  gnome-terminal not available, starting in background...${NC}"
    nohup npm start > frontend.log 2>&1 &
    FRONTEND_PID=$!
    echo -e "${GREEN}✅ Frontend started in background (PID: $FRONTEND_PID)${NC}"
    echo -e "${YELLOW}   Logs: tail -f $FRONTEND_DIR/frontend.log${NC}"
}

# Wait for frontend to be ready
wait_for_service "http://localhost:4200" "Frontend UI"

# Create test payloads directory
echo -e "\n${BLUE}📝 Creating test payloads...${NC}"
mkdir -p "$PROJECT_DIR/test-payloads"

cat > "$PROJECT_DIR/test-payloads/bcb-trade-loan.json" << 'EOF'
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
EOF

cat > "$PROJECT_DIR/test-payloads/personal-loan.json" << 'EOF'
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
EOF

echo -e "${GREEN}✅ Test payloads created in test-payloads/ directory${NC}"

# Final status
echo -e "\n${GREEN}🎉 Development environment is ready!${NC}"
echo -e "${GREEN}==================================\n${NC}"

echo -e "${BLUE}📊 Services:${NC}"
echo -e "   🌐 Frontend UI:      ${GREEN}http://localhost:4200${NC}"
echo -e "   🔧 Backend API:      ${GREEN}http://localhost:8080${NC}"
echo -e "   📊 Data Index:       ${GREEN}http://localhost:8180${NC}"
echo -e "   📖 API Docs:         ${GREEN}http://localhost:8080/q/swagger-ui${NC}"
echo -e "   ❤️  Health Check:     ${GREEN}http://localhost:8080/q/health${NC}"
echo -e "   📧 Mailpit (Emails): ${GREEN}http://localhost:54324${NC}"

echo -e "\n${BLUE}🧪 Test Commands:${NC}"
echo -e "   # Send BCB Trade Loan (triggers process)"
echo -e "   ${YELLOW}curl -X POST http://localhost:8080/webhooks/loans \\${NC}"
echo -e "   ${YELLOW}     -H \"Content-Type: application/json\" \\${NC}"
echo -e "   ${YELLOW}     -d @test-payloads/bcb-trade-loan.json${NC}"
echo ""
echo -e "   # Send Personal Loan (ignored by process)"
echo -e "   ${YELLOW}curl -X POST http://localhost:8080/webhooks/loans \\${NC}"
echo -e "   ${YELLOW}     -H \"Content-Type: application/json\" \\${NC}"
echo -e "   ${YELLOW}     -d @test-payloads/personal-loan.json${NC}"
echo ""
echo -e "   # Check email notifications"
echo -e "   ${YELLOW}curl http://localhost:8080/email-notifications${NC}"
echo ""
echo -e "   # Check audit trails"
echo -e "   ${YELLOW}curl http://localhost:8080/audit-trails${NC}"

echo -e "\n${BLUE}📱 Navigation:${NC}"
echo -e "   📊 Dashboard         →  ${GREEN}http://localhost:4200/dashboard${NC}"
echo -e "   🔍 Loans Monitoring  →  ${GREEN}http://localhost:4200/loans-monitoring${NC}"
echo -e "   📧 Email Queue       →  ${GREEN}http://localhost:4200/email-notifications${NC}"
echo -e "   📋 Audit Trails     →  ${GREEN}http://localhost:4200/audit-trails${NC}"

echo -e "\n${BLUE}ℹ️  Notes:${NC}"
echo -e "   • Email processor runs every 10 seconds"
echo -e "   • BPMN processes only BCB_TRADE_LOAN types"
echo -e "   • All tables are auto-created on first run"
echo -e "   • Live reload is enabled for both services"
echo -e "   • See README.md for configuration options"

echo -e "\n${BLUE}🔄 Script Options:${NC}"
echo -e "   • ${YELLOW}./start-dev.sh --restart${NC}     - Kill existing processes and restart"
echo -e "   • ${YELLOW}./start-dev.sh --kill-ports${NC}  - Only kill processes on ports 8080/4200"
echo -e "   • ${YELLOW}./start-dev.sh --help${NC}        - Show help message"

echo -e "\n${YELLOW}Press Ctrl+C to stop the services${NC}"

# Keep script running
while true; do
    sleep 10
    # Check if services are still running
    if ! curl -s http://localhost:8080/q/health >/dev/null 2>&1; then
        echo -e "\n${RED}⚠️  Backend service appears to be down${NC}"
    fi
    if ! curl -s http://localhost:4200 >/dev/null 2>&1; then
        echo -e "\n${RED}⚠️  Frontend service appears to be down${NC}"
    fi
done