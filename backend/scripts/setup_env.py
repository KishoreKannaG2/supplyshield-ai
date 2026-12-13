#!/usr/bin/env python3
"""Set up environment variables for SupplyShield AI application."""

import os

# Create .env file with default values
env_content = """# SupplyShield AI Environment Variables

# Database Configuration
DATABASE_URL=sqlite:///./supplyshield.db

# JWT Authentication
JWT_SECRET_KEY=your-secret-key-change-this-in-production
JWT_ALGORITHM=HS256

# Application Settings
APP_HOST=0.0.0.0
APP_PORT=8000
DEBUG=true

# Demo Account Credentials
DEMO_EMAIL=demo@supplyshield.com
DEMO_PASSWORD=password123
"""

with open('/Users/sunderganesan/Downloads/kk/supply-chain/backend/.env', 'w') as f:
    f.write(env_content)

print("Environment file created at backend/.env")
print("Note: Please update JWT_SECRET_KEY in production with a strong, random value.")