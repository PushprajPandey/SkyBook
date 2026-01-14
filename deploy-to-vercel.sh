#!/bin/bash

# Flight Booking System - Vercel Deployment Script
# This script guides you through deploying to Vercel

set -e

echo "🚀 Flight Booking System - Vercel Deployment"
echo "=============================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if Vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo -e "${RED}❌ Vercel CLI not found${NC}"
    echo "Installing Vercel CLI..."
    npm install -g vercel
fi

echo -e "${GREEN}✅ Vercel CLI installed${NC}"
echo ""

# Check if logged in
echo "Checking Vercel login status..."
if ! vercel whoami &> /dev/null; then
    echo -e "${YELLOW}⚠️  Not logged in to Vercel${NC}"
    echo "Please log in to Vercel:"
    vercel login
fi

echo -e "${GREEN}✅ Logged in to Vercel${NC}"
echo ""

# Ask for MongoDB URI
echo -e "${BLUE}📋 MongoDB Configuration${NC}"
echo "Please enter your MongoDB Atlas connection string:"
echo "Format: mongodb+srv://<user>:<password>@cluster.mongodb.net/flightdb"
read -p "MongoDB URI: " MONGODB_URI

if [ -z "$MONGODB_URI" ]; then
    echo -e "${RED}❌ MongoDB URI is required${NC}"
    exit 1
fi

echo ""
echo -e "${BLUE}🔧 Deployment Options${NC}"
echo "1. Deploy Backend Only"
echo "2. Deploy Frontend Only"
echo "3. Deploy Both (Recommended)"
read -p "Select option (1-3): " DEPLOY_OPTION

case $DEPLOY_OPTION in
    1)
        echo -e "${BLUE}📦 Deploying Backend...${NC}"
        
        # Deploy backend
        echo "Deploying backend to Vercel..."
        cd "$(dirname "$0")"
        vercel --prod
        
        # Get backend URL
        echo ""
        echo -e "${GREEN}✅ Backend deployed successfully!${NC}"
        echo ""
        echo "Next steps:"
        echo "1. Set environment variables in Vercel dashboard:"
        echo "   - MONGODB_URI"
        echo "   - NODE_ENV=production"
        echo "2. Seed the database:"
        echo "   curl -X POST https://your-backend.vercel.app/api/seed"
        ;;
        
    2)
        echo -e "${BLUE}📦 Deploying Frontend...${NC}"
        
        # Deploy frontend
        cd "$(dirname "$0")/frontend"
        vercel --prod
        
        echo ""
        echo -e "${GREEN}✅ Frontend deployed successfully!${NC}"
        ;;
        
    3)
        echo -e "${BLUE}📦 Deploying Full Stack Application...${NC}"
        echo ""
        
        # Deploy backend first
        echo "Step 1/3: Deploying Backend..."
        cd "$(dirname "$0")"
        BACKEND_URL=$(vercel --prod 2>&1 | grep -o 'https://[^ ]*' | head -1)
        
        if [ -z "$BACKEND_URL" ]; then
            echo -e "${RED}❌ Backend deployment failed${NC}"
            exit 1
        fi
        
        echo -e "${GREEN}✅ Backend deployed: $BACKEND_URL${NC}"
        echo ""
        
        # Set environment variables
        echo "Step 2/3: Setting environment variables..."
        echo "$MONGODB_URI" | vercel env add MONGODB_URI production
        echo "production" | vercel env add NODE_ENV production
        
        echo -e "${GREEN}✅ Environment variables set${NC}"
        echo ""
        
        # Seed database
        echo "Step 3/3: Seeding database..."
        curl -X POST "$BACKEND_URL/api/seed" || echo -e "${YELLOW}⚠️  Database seeding failed (you can do this manually)${NC}"
        
        echo ""
        echo -e "${GREEN}✅ Full deployment complete!${NC}"
        echo ""
        echo "📋 Deployment Summary:"
        echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
        echo "Backend URL:  $BACKEND_URL"
        echo ""
        echo "Next steps:"
        echo "1. Test backend: $BACKEND_URL/api/health"
        echo "2. Update CORS in backend/server.js with frontend URL"
        echo "3. Redeploy backend: vercel --prod"
        echo "4. Test the application"
        ;;
        
    *)
        echo -e "${RED}❌ Invalid option${NC}"
        exit 1
        ;;
esac

echo ""
echo -e "${GREEN}🎉 Deployment process complete!${NC}"
echo ""
echo "📚 For detailed instructions, see:"
echo "   - VERCEL_DEPLOYMENT_CHECKLIST.md"
echo "   - VERCEL_DEPLOYMENT.md"
