#!/bin/bash

# RMS AI Features - Quick Start Setup Script
# This script installs all required dependencies and sets up the environment

set -e

echo "Installing dependencies..."

# Backend dependencies
cd backend
npm install axios twilio

# Frontend dependencies (if needed)
cd ../frontend
npm install --no-save

echo ""
echo "=================================================================================="
echo "Next Steps:"
echo "=================================================================================="
echo ""
echo "1. Setup Environment Variables:"
echo "   Copy backend/.env.example to backend/.env"
echo "   Update with your API keys for:"
echo "   - OpenAI API key (for ChatGPT)"
echo "   - GitHub API key"
echo "   - Twilio credentials (for WhatsApp)"
echo "   - LinkedIn OAuth credentials"
echo ""
echo "2. Run Database Migration:"
echo "   cd backend"
echo "   npx prisma migrate dev --name \"add_ai_features\""
echo ""
echo "3. Start the development server:"
echo "   npm run start:dev"
echo ""
echo "4. View Prisma Studio (optional):"
echo "   npx prisma studio"
echo ""
echo "5. Test the APIs using curl or your API client"
echo ""
echo "=================================================================================="
echo "Documentation:"
echo "=================================================================================="
echo "See AI_FEATURES_SETUP.md for detailed setup instructions"
echo ""
