#!/bin/bash

# Flight Booking System Deployment Script
# Usage: ./deploy.sh [environment]
# Example: ./deploy.sh production

set -e  # Exit on any error

ENVIRONMENT=${1:-development}
PROJECT_ROOT=$(pwd)

echo "🚀 Starting deployment for environment: $ENVIRONMENT"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if required tools are installed
check_dependencies() {
    print_status "Checking dependencies..."
    
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed"
        exit 1
    fi
    
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed"
        exit 1
    fi
    
    if ! command -v mongod &> /dev/null; then
        print_warning "MongoDB is not installed or not in PATH"
    fi
    
    print_status "Dependencies check completed"
}

# Install backend dependencies
install_backend() {
    print_status "Installing backend dependencies..."
    cd "$PROJECT_ROOT/backend"
    
    if [ "$ENVIRONMENT" = "production" ]; then
        npm ci --production
    else
        npm install
    fi
    
    print_status "Backend dependencies installed"
}

# Install frontend dependencies and build
install_frontend() {
    print_status "Installing frontend dependencies..."
    cd "$PROJECT_ROOT/frontend"
    
    npm install
    
    if [ "$ENVIRONMENT" = "production" ]; then
        print_status "Building frontend for production..."
        npm run build
    fi
    
    print_status "Frontend setup completed"
}

# Setup database
setup_database() {
    print_status "Setting up database..."
    cd "$PROJECT_ROOT/backend"
    
    # Check if MongoDB is running
    if ! pgrep -x "mongod" > /dev/null; then
        print_warning "MongoDB is not running. Please start MongoDB first."
        return 1
    fi
    
    # Seed database
    npm run seed
    
    # Optimize database
    npm run optimize
    
    print_status "Database setup completed"
}

# Run tests
run_tests() {
    if [ "$ENVIRONMENT" != "production" ]; then
        print_status "Running tests..."
        
        # Backend tests
        cd "$PROJECT_ROOT/backend"
        npm test
        
        # Frontend tests (if they exist)
        cd "$PROJECT_ROOT/frontend"
        if [ -f "package.json" ] && grep -q '"test"' package.json; then
            npm test -- --run
        fi
        
        print_status "All tests passed"
    else
        print_status "Skipping tests in production deployment"
    fi
}

# Start services
start_services() {
    print_status "Starting services..."
    cd "$PROJECT_ROOT/backend"
    
    if [ "$ENVIRONMENT" = "production" ]; then
        # Use PM2 for production
        if command -v pm2 &> /dev/null; then
            npm run deploy:production
            print_status "Backend started with PM2"
        else
            print_warning "PM2 not found. Starting with npm start..."
            npm start &
        fi
    else
        print_status "For development, run 'npm run dev' in backend directory"
        print_status "For frontend, run 'npm run dev' in frontend directory"
    fi
}

# Health check
health_check() {
    if [ "$ENVIRONMENT" = "production" ]; then
        print_status "Performing health check..."
        sleep 5  # Wait for services to start
        
        # Check backend health
        if curl -f http://localhost:5000/api/health > /dev/null 2>&1; then
            print_status "Backend health check passed"
        else
            print_error "Backend health check failed"
            return 1
        fi
    fi
}

# Cleanup function
cleanup() {
    print_status "Cleaning up temporary files..."
    # Add any cleanup tasks here
}

# Main deployment function
deploy() {
    print_status "Starting deployment process..."
    
    check_dependencies
    install_backend
    install_frontend
    
    if [ "$ENVIRONMENT" != "production" ]; then
        run_tests
    fi
    
    setup_database
    start_services
    health_check
    cleanup
    
    print_status "🎉 Deployment completed successfully!"
    
    if [ "$ENVIRONMENT" = "production" ]; then
        echo ""
        echo "Production deployment notes:"
        echo "- Backend is running on port 5000"
        echo "- Frontend build is in frontend/dist/"
        echo "- Configure your web server to serve the frontend"
        echo "- Monitor logs with: npm run deploy:logs"
        echo "- Stop services with: npm run deploy:stop"
    else
        echo ""
        echo "Development setup complete:"
        echo "- Run 'cd backend && npm run dev' to start backend"
        echo "- Run 'cd frontend && npm run dev' to start frontend"
        echo "- Access frontend at http://localhost:3000"
        echo "- Access backend at http://localhost:5000"
    fi
}

# Handle script interruption
trap cleanup EXIT

# Run deployment
deploy