#!/bin/bash

# Saffron Stays CRM Deployment Script
# This script ensures consistent, predictable deployments

echo "🚀 Deploying Saffron Stays CRM..."

# Check if wrangler is installed
if ! command -v wrangler &> /dev/null; then
    echo "❌ Wrangler not found. Installing..."
    npm install -g wrangler
fi

# Get Cloudflare API Token
if [ -z "$CLOUDFLARE_API_TOKEN" ]; then
    echo "⚠️  CLOUDFLARE_API_TOKEN not set"
    echo "Please set it with: export CLOUDFLARE_API_TOKEN=your_token"
    echo "Or create one at: https://dash.cloudflare.com/profile/api-tokens"
    exit 1
fi

# Deploy to production
echo "📦 Deploying to Cloudflare Pages..."
wrangler pages deploy public \
    --project-name=saffronstays-crm \
    --branch=master \
    --commit-dirty=true

echo "✅ Deployment complete!"
echo ""
echo "🔗 Your CRM should be available at:"
echo "   Production: https://saffronstays-crm.pages.dev"
echo ""
echo "💡 Tip: Bookmark this URL for easy access!"

# Show recent deployments
echo ""
echo "📋 Recent deployments:"
wrangler pages deployment list --project-name=saffronstays-crm | head -5