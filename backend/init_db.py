# SupplyShield AI - Database Initialization Script

"""
Database initialization and migration script.
Creates database tables and generates demo data.
"""

from app.database import Base, engine, SessionLocal, User, Product, Supplier, DemandHistory, InventoryMovement, PurchaseOrder, PurchaseOrderItem, SupplierDelivery, Alert, Forecast, RiskAssessment
from datetime import datetime, timedelta
import random
import json

def init_database():
    """Initialize database by creating all tables."""
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("Database tables created successfully!")

def generate_demo_data():
    """Generate realistic demo data for demonstration."""
    print("Generating demo data...")

    db = SessionLocal()

    try:
        # Check if data already exists
        if db.query(User).count() > 0:
            print("Demo data already exists. Skipping...")
            return

        # Create demo user
        demo_user = User(
            email="demo@supplyshield.com",
            hashed_password="$2b$12$EixZaYVkOIKJ9w8bFhPpCOeJvWDcUL5q4Lq2F0d8r5q3K8hA7q3E6K",  # password123
            is_active=True,
            is_superuser=True
        )
        db.add(demo_user)
        db.commit()
        db.refresh(demo_user)

        # Create demo suppliers
        supplier_categories = [
            {"name": "Global Electronics Inc.", "reliability": 0.95, "avg_lead": 7},
            {"name": "China Manufacturing Co.", "reliability": 0.85, "avg_lead": 14},
            {"name": "European Components Ltd.", "reliability": 0.90, "avg_lead": 10},
            {"name": "US Parts Manufacturer", "reliability": 0.88, "avg_lead": 5},
            {"name": "Asian Suppliers Network", "reliability": 0.82, "avg_lead": 21},
        ]

        suppliers = []
        for supplier_data in supplier_categories:
            supplier = Supplier(
                name=supplier_data["name"],
                contact_email=f"contact@{supplier_data['name'].lower().replace(' ', '')}.com",
                contact_phone=f"+{random.randint(1, 9)}{random.randint(100, 999)}{random.randint(100, 999)}",
                average_delivery_time=supplier_data["avg_lead"],
                promised_lead_time=supplier_data["avg_lead"],
                reliability_score=supplier_data["reliability"],
                owner_id=demo_user.id
            )
            db.add(supplier)
            suppliers.append(supplier)

        db.commit()
        for supplier in suppliers:
            db.refresh(supplier)

        # Create products with realistic patterns
        product_templates = [
            {
                "name": "Smartphone X200",
                "category": "Electronics",
                "sku": "ELEC-SMP-X200",
                "demand_pattern": "stable",
                "demand_multiplier": 1.0
            },
            {
                "name": "Laptop Pro 15",
                "category": "Computing",
                "sku": "COMP-LAP-15",
                "demand_pattern": "stable",
                "demand_multiplier": 1.0
            },
            {
                "name": "Bluetooth Headphones",
                "category": "Audio",
                "sku": "AUDIO-BTH-01",
                "demand_pattern": "increasing",
                "demand_multiplier": 1.5
            },
            {
                "name": "Wireless Charger",
                "category": "Accessories",
                "sku": "ACCS-CHR-01",
                "demand_pattern": "seasonal",
                "demand_multiplier": 1.2
            },
            {
                "name": "Gaming Mouse",
                "category": "Gaming",
                "sku": "GM-250",
                "demand_pattern": "increasing",
                "demand_multiplier": 1.8
            },
            {
                "name": "Monitor 27\"",
                "category": "Display",
                "sku": "DISP-27FHD",
                "demand_pattern": "stable",
                "demand_multiplier": 1.0
            },
            {
                "name": "Keyboard Mechanical",
                "category": "Input Devices",
                "sku": "KBM-MEC-01",
                "demand_pattern": "stable",
                "demand_multiplier": 1.0
            },
            {
                "name": "Smart Watch",
                "category": "Wearables",
                "sku": "WRB-SWATCH",
                "demand_pattern": "seasonal",
                "demand_multiplier": 1.3
            },
            {
                "name": "USB-C Cable",
                "category": "Accessories",
                "sku": "ACCS-USBC-1M",
                "demand_pattern": "stable",
                "demand_multiplier": 1.0
            },
            {
                "name": "Power Bank 10000mAh",
                "category": "Accessories",
                "sku": "ACCS-PW-10K",
                "demand_pattern": "increasing",
                "demand_multiplier": 1.6
            }
        ]

        products = []
        for template in product_templates:
            # Generate base demand based on pattern
            base_daily_demand = random.randint(10, 50) * template["demand_multiplier"]

            # Determine current stock level based on product type
            if template["demand_pattern"] == "seasonal":
                # Seasonal products might have lower stock
                current_stock = random.uniform(0, base_daily_demand * 2)
            elif template["demand_pattern"] == "increasing":
                # Increasing demand products might be at lower stock
                current_stock = random.uniform(0, base_daily_demand)
            else:
                # Stable products have healthy stock
                current_stock = random.uniform(base_daily_demand * 2, base_daily_demand * 5)

            # Generate realistic SKU numbers
            product = Product(
                name=template["name"],
                category=template["category"],
                sku=template["sku"],
                current_stock=current_stock,
                minimum_stock=max(10, int(base_daily_demand * 0.5)),
                maximum_stock=max(100, int(current_stock * 2)),
                unit_price=round(random.uniform(20, 500), 2),
                average_daily_demand=round(base_daily_demand, 2),
                supplier_id=random.choice(suppliers).id,
                lead_time_days=random.randint(5, 20),
                safety_stock=round(random.uniform(5, current_stock * 0.2), 2),
                last_restock_date=datetime.utcnow() - timedelta(days=random.randint(1, 30)),
                owner_id=demo_user.id
            )
            db.add(product)
            products.append(product)

        db.commit()
        for product in products:
            db.refresh(product)

        # Generate demand history for each product
        for product in products:
            start_date = datetime.utcnow() - timedelta(days=180)
            demand_pattern = determine_demand_pattern(product.name)

            for i in range(180):
                date = start_date + timedelta(days=i)

                # Base demand with variations based on pattern
                base_demand = product.average_daily_demand

                # Add seasonal variation
                seasonal_factor = 1.0
                if "seasonal" in demand_pattern:
                    seasonal_factor = 1.5 if i % 90 < 45 else 0.7

                # Add trend for increasing patterns
                trend_factor = 1.0
                if "increasing" in demand_pattern:
                    trend_factor = 1.0 + (i / 180) * 0.5

                # Random variation
                random_factor = random.uniform(0.8, 1.2)

                demand = int(base_demand * seasonal_factor * trend_factor * random_factor)
                demand = max(1, demand)  # Ensure at least 1

                demand_history = DemandHistory(
                    product_id=product.id,
                    date=date,
                    demand_quantity=demand
                )
                db.add(demand_history)

        db.commit()

        # Create some inventory movements
        for product in products[:5]:  # Just some products for demo
            # IN movements
            for _ in range(random.randint(2, 4)):
                movement_date = datetime.utcnow() - timedelta(days=random.randint(1, 60))
                movement = InventoryMovement(
                    product_id=product.id,
                    movement_type="IN",
                    quantity=random.randint(20, 100),
                    reference_type="purchase_order",
                    reference_id=random.randint(1, 10),
                    movement_date=movement_date
                )
                db.add(movement)

        db.commit()

        # Create alerts for products at risk
        for product in products:
            # Calculate current risk
            current_demand = product.average_daily_demand
            lead_time = product.lead_time_days
            reorder_point = (current_demand * lead_time) + product.safety_stock

            if product.current_stock <= reorder_point:
                alert = Alert(
                    user_id=demo_user.id,
                    product_id=product.id,
                    title="Low Inventory Alert",
                    description=f"Product {product.name} is at or below its reorder point of {reorder_point:.2f}",
                    severity="HIGH" if product.current_stock <= 0 else "MEDIUM",
                    is_read=False
                )
                db.add(alert)

        db.commit()

        print("Demo data generation completed successfully!")
        print(f"Created:")
        print(f"  - 1 user")
        print(f"  - {len(suppliers)} suppliers")
        print(f"  - {len(products)} products")
        print(f"  - 180 days of demand history per product")
        print(f"  - {5 * random.randint(2, 4)} inventory movements")

    except Exception as e:
        db.rollback()
        print(f"Error generating demo data: {e}")
        raise
    finally:
        db.close()

def determine_demand_pattern(product_name: str) -> str:
    """Determine demand pattern based on product characteristics."""
    name_lower = product_name.lower()

    # Assign patterns based on product characteristics
    if any(word in name_lower for word in ["smartphone", "laptop", "monitor", "keyboard"]):
        return "stable"
    elif any(word in name_lower for word in ["headphones", "power bank"]):
        return "increasing"
    elif any(word in name_lower for word in ["charger", "mouse", "watch"]):
        return "seasonal"
    else:
        return "stable"