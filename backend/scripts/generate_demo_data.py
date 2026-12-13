#!/usr/bin/env python3
"""Generate demo data for SupplyShield AI application."""

import sys
sys.path.insert(0, '/Users/sunderganesan/Downloads/kk/supply-chain/backend/app')

from init_db import generate_demo_data

if __name__ == "__main__":
    generate_demo_data()