#!/bin/bash
# SaffronStays CRM - Manual Deployment Script
# Usage: ./deploy.sh <CLOUDFLARE_API_TOKEN> <ACCOUNT_ID>

API_TOKEN=$1
ACCOUNT_ID=$2
PROJECT_NAME="saffronstays-crm"

if [ -z "$API_TOKEN" ] || [ -z "$ACCOUNT_ID" ]; then
    echo "Usage: ./deploy.sh <CLOUDFLARE_API_TOKEN> <ACCOUNT_ID>"
    echo ""
    echo "Get your API Token from: https://dash.cloudflare.com/profile/api-tokens"
    echo "Get your Account ID from: https://dash.cloudflare.com/ (right sidebar)"
    exit 1
fi

echo "🚀 Deploying SaffronStays CRM to Cloudflare Pages..."

# Check if wrangler is available
if ! command -v npx &> /dev/null; then
    echo "❌ npx not found. Installing wrangler..."
    npm install -g wrangler
fi

# Create project if it doesn't exist
echo "📦 Creating project (if not exists)..."
curl -s -X POST "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/pages/projects" \
  -H "Authorization: Bearer $API_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"$PROJECT_NAME\",\"production_branch\":\"master\"}" > /dev/null

# Deploy
echo "☁️ Uploading to Cloudflare Pages..."
CLOUDFLARE_API_TOKEN=$API_TOKEN npx wrangler pages deploy public \
  --project-name=$PROJECT_NAME \
  --branch=master \
  --account-id=$ACCOUNT_ID

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Deployment successful!"
    echo "🌐 Your CRM will be live at: https://$PROJECT_NAME.pages.dev"
    echo ""
    echo "⏱️ It may take 1-2 minutes for the site to propagate globally."
else
    echo ""
    echo "❌ Deployment failed. Please check your API token and account ID."
fi
