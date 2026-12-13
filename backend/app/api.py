# SupplyShield AI - Complete API Routes

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from pydantic import BaseModel, Field
from datetime import datetime, timedelta
import json

from .database import get_db, User, Product, Supplier, DemandHistory, InventoryMovement, PurchaseOrder, PurchaseOrderItem, SupplierDelivery, Alert, Forecast, RiskAssessment
from .auth import get_current_active_user, create_access_token, verify_password, get_password_hash

router = APIRouter(prefix="/api", tags=["SupplyShield"])

# ============================================================
# Authentication Routes
# ============================================================

class UserCreate(BaseModel):
    email: str = Field(..., description="User email address")
    password: str = Field(..., min_length=6, description="User password")

class UserLogin(BaseModel):
    email: str = Field(..., description="User email address")
    password: str = Field(..., description="User password")

class UserResponse(BaseModel):
    id: int
    email: str
    is_active: bool
    is_superuser: bool
    created_at: datetime

    class Config:
        from_attributes = True

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

@router.post("/auth/register", response_model=TokenResponse, tags=["Authentication"])
async def register(user: UserCreate, db: Session = Depends(get_db)):
    """Register a new user"""
    # Check if user already exists
    db_user = db.query(User).filter(User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    # Create new user with hashed password
    hashed_password = get_password_hash(user.password)
    db_user = User(
        email=user.email,
        hashed_password=hashed_password
    )

    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    # Generate JWT token
    access_token = create_access_token(data={"sub": str(db_user.id)})

    return {
        "user": UserResponse.from_orm(db_user),
        "access_token": access_token,
        "token_type": "bearer"
    }

@router.post("/auth/login", response_model=TokenResponse, tags=["Authentication"])
async def login(user: UserLogin, db: Session = Depends(get_db)):
    """User login"""
    # Check if user exists
    db_user = db.query(User).filter(User.email == user.email).first()
    if not db_user:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    # Check password
    if not verify_password(user.password, db_user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    # Generate JWT token
    access_token = create_access_token(data={"sub": str(db_user.id)})

    return {
        "user": UserResponse.from_orm(db_user),
        "access_token": access_token,
        "token_type": "bearer"
    }

@router.post("/auth/logout", tags=["Authentication"])
async def logout(current_user: User = Depends(get_current_active_user)):
    """User logout"""
    # In a real implementation, you would invalidate the token
    return {"message": "Successfully logged out"}

@router.get("/auth/me", response_model=UserResponse, tags=["Authentication"])
async def get_current_user_info(current_user: User = Depends(get_current_active_user)):
    """Get current user information"""
    return UserResponse.from_orm(current_user)


# ============================================================
# Response Schemas
# ============================================================

class ProductResponse(BaseModel):
    id: int
    name: str
    category: Optional[str] = None
    sku: str
    current_stock: float
    minimum_stock: float
    maximum_stock: float
    unit_price: float
    average_daily_demand: float
    supplier_id: Optional[int] = None
    lead_time_days: int
    safety_stock: float
    last_restock_date: Optional[datetime] = None
    created_at: datetime
    owner_id: int

    class Config:
        from_attributes = True

class SupplierResponse(BaseModel):
    id: int
    name: str
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    average_delivery_time: float
    promised_lead_time: float
    reliability_score: float
    created_at: datetime
    owner_id: int

    class Config:
        from_attributes = True

class DemandHistoryResponse(BaseModel):
    id: int
    product_id: int
    date: datetime
    demand_quantity: int
    created_at: datetime

    class Config:
        from_attributes = True

class InventoryMovementResponse(BaseModel):
    id: int
    product_id: int
    movement_type: str
    quantity: float
    reference_type: Optional[str] = None
    reference_id: Optional[int] = None
    movement_date: datetime

    class Config:
        from_attributes = True

class AlertResponse(BaseModel):
    id: int
    user_id: int
    product_id: Optional[int] = None
    title: str
    description: str
    severity: str
    is_read: bool
    created_at: datetime
    resolved_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class ForecastResponse(BaseModel):
    id: int
    product_id: int
    user_id: int
    horizon_days: int
    model_used: str
    mape: Optional[float] = None
    rmse: Optional[float] = None
    mae: Optional[float] = None
    forecast_data: Optional[str] = None
    actual_demand: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class RiskAssessmentResponse(BaseModel):
    id: int
    product_id: int
    user_id: int
    current_stock: float
    forecasted_daily_demand: float
    lead_time_days: int
    safety_stock: float
    reorder_point: float
    days_until_stockout: Optional[float] = None
    risk_category: str
    explanation: str
    calculated_at: datetime

    class Config:
        from_attributes = True


# ============================================================
# Request Schemas
# ============================================================

class ProductCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255, description="Product name")
    category: Optional[str] = Field(None, max_length=100, description="Product category")
    sku: str = Field(..., min_length=1, max_length=50, description="Stock keeping unit")
    current_stock: float = Field(0.0, ge=0, description="Current stock level")
    minimum_stock: float = Field(0.0, ge=0, description="Minimum stock level")
    maximum_stock: float = Field(..., gt=0, description="Maximum stock level")
    unit_price: float = Field(0.0, ge=0, description="Unit price")
    average_daily_demand: float = Field(0.0, ge=0, description="Average daily demand")
    supplier_id: Optional[int] = Field(None, description="Supplier ID")
    lead_time_days: int = Field(7, ge=1, description="Lead time in days")
    safety_stock: float = Field(0.0, ge=0, description="Safety stock level")

class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    category: Optional[str] = Field(None, max_length=100)
    current_stock: Optional[float] = Field(None, ge=0)
    minimum_stock: Optional[float] = Field(None, ge=0)
    maximum_stock: Optional[float] = Field(None, gt=0)
    unit_price: Optional[float] = Field(None, ge=0)
    average_daily_demand: Optional[float] = Field(None, ge=0)
    supplier_id: Optional[int] = Field(None)
    lead_time_days: Optional[int] = Field(None, ge=1)
    safety_stock: Optional[float] = Field(None, ge=0)

class SupplierCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255, description="Supplier name")
    contact_email: Optional[str] = Field(None, max_length=255, description="Contact email")
    contact_phone: Optional[str] = Field(None, max_length=50, description="Contact phone")
    average_delivery_time: float = Field(7.0, ge=0, description="Average delivery time in days")
    promised_lead_time: float = Field(7.0, ge=0, description="Promised lead time in days")
    reliability_score: float = Field(1.0, ge=0, le=1, description="Reliability score 0-1")

class SupplierUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    contact_email: Optional[str] = Field(None, max_length=255)
    contact_phone: Optional[str] = Field(None, max_length=50)
    average_delivery_time: Optional[float] = Field(None, ge=0)
    promised_lead_time: Optional[float] = Field(None, ge=0)
    reliability_score: Optional[float] = Field(None, ge=0, le=1)

class DemandHistoryCreate(BaseModel):
    product_id: int = Field(..., description="Product ID")
    date: datetime = Field(..., description="Date")
    demand_quantity: int = Field(..., ge=0, description="Demand quantity")

class InventoryMovementCreate(BaseModel):
    product_id: int = Field(..., description="Product ID")
    movement_type: str = Field(..., description="IN, OUT, or ADJUSTMENT")
    quantity: float = Field(..., ge=0, description="Movement quantity")
    reference_type: Optional[str] = Field(None, description="Reference type")
    reference_id: Optional[int] = Field(None, description="Reference ID")

class PurchaseOrderCreate(BaseModel):
    supplier_id: int = Field(..., description="Supplier ID")
    expected_delivery: datetime = Field(..., description="Expected delivery date")
    items: List[dict] = Field(..., description="List of items with product_id, quantity, unit_price")

class PurchaseOrderUpdate(BaseModel):
    status: Optional[str] = Field(None, description="Order status")
    expected_delivery: Optional[datetime] = Field(None, description="Expected delivery date")
    actual_delivery: Optional[datetime] = Field(None, description="Actual delivery date")


# ============================================================
# Product Routes
# ============================================================

@router.get("/products", response_model=List[ProductResponse], tags=["Products"])
async def list_products(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    category: Optional[str] = None,
    search: Optional[str] = None,
    risk_filter: Optional[str] = None
):
    """List all products with optional filtering"""
    query = db.query(Product)

    if category:
        query = query.filter(Product.category == category)
    if search:
        query = query.filter(
            Product.name.ilike(f"%{search}%") | Product.sku.ilike(f"%{search}%")
        )

    products = query.all()

    # Apply risk filter if specified
    if risk_filter:
        filtered = []
        for p in products:
            # Calculate risk for each product
            avg_demand = p.average_daily_demand or 1.0
            lead_time = p.lead_time_days
            safety_stock = p.safety_stock or 0
            reorder_point = (avg_demand * lead_time) + safety_stock
            days_until_stockout = p.current_stock / avg_demand if avg_demand > 0 else float('inf')

            if days_until_stockout <= 0:
                risk = "CRITICAL"
            elif days_until_stockout <= lead_time:
                risk = "CRITICAL"
            elif days_until_stockout <= lead_time + 3:
                risk = "HIGH"
            elif days_until_stockout <= lead_time + 7:
                risk = "MEDIUM"
            else:
                risk = "LOW"

            if risk == risk_filter:
                filtered.append(p)
        products = filtered

    return products

@router.post("/products", response_model=ProductResponse, tags=["Products"])
async def create_product(
    product: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Create a new product"""
    # Check if SKU already exists
    existing = db.query(Product).filter(Product.sku == product.sku).first()
    if existing:
        raise HTTPException(status_code=400, detail="SKU already exists")

    db_product = Product(
        name=product.name,
        category=product.category,
        sku=product.sku,
        current_stock=product.current_stock,
        minimum_stock=product.minimum_stock,
        maximum_stock=product.maximum_stock,
        unit_price=product.unit_price,
        average_daily_demand=product.average_daily_demand,
        supplier_id=product.supplier_id,
        lead_time_days=product.lead_time_days,
        safety_stock=product.safety_stock,
        owner_id=current_user.id,
    )
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product

@router.get("/products/{product_id}", response_model=ProductResponse, tags=["Products"])
async def get_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get product by ID"""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@router.put("/products/{product_id}", response_model=ProductResponse, tags=["Products"])
async def update_product(
    product_id: int,
    product: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Update a product"""
    db_product = db.query(Product).filter(Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")

    update_data = product.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_product, field, value)

    db.commit()
    db.refresh(db_product)
    return db_product

@router.delete("/products/{product_id}", tags=["Products"])
async def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Delete a product"""
    db_product = db.query(Product).filter(Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(db_product)
    db.commit()
    return {"message": "Product deleted successfully"}

@router.get("/products/categories/list", tags=["Products"])
async def list_categories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """List all product categories"""
    categories = db.query(Product.category).distinct().all()
    return [c[0] for c in categories if c[0]]


# ============================================================
# Supplier Routes
# ============================================================

@router.get("/suppliers", response_model=List[SupplierResponse], tags=["Suppliers"])
async def list_suppliers(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """List all suppliers"""
    suppliers = db.query(Supplier).all()
    return suppliers

@router.post("/suppliers", response_model=SupplierResponse, tags=["Suppliers"])
async def create_supplier(
    supplier: SupplierCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Create a new supplier"""
    db_supplier = Supplier(
        name=supplier.name,
        contact_email=supplier.contact_email,
        contact_phone=supplier.contact_phone,
        average_delivery_time=supplier.average_delivery_time,
        promised_lead_time=supplier.promised_lead_time,
        reliability_score=supplier.reliability_score,
        owner_id=current_user.id,
    )
    db.add(db_supplier)
    db.commit()
    db.refresh(db_supplier)
    return db_supplier

@router.get("/suppliers/{supplier_id}", response_model=SupplierResponse, tags=["Suppliers"])
async def get_supplier(
    supplier_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get supplier by ID"""
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    return supplier

@router.put("/suppliers/{supplier_id}", response_model=SupplierResponse, tags=["Suppliers"])
async def update_supplier(
    supplier_id: int,
    supplier: SupplierUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Update a supplier"""
    db_supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not db_supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    update_data = supplier.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_supplier, field, value)

    db.commit()
    db.refresh(db_supplier)
    return db_supplier

@router.delete("/suppliers/{supplier_id}", tags=["Suppliers"])
async def delete_supplier(
    supplier_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Delete a supplier"""
    db_supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not db_supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    db.delete(db_supplier)
    db.commit()
    return {"message": "Supplier deleted successfully"}

@router.get("/suppliers/{supplier_id}/products", tags=["Suppliers"])
async def get_supplier_products(
    supplier_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get products supplied by a supplier"""
    products = db.query(Product).filter(Product.supplier_id == supplier_id).all()
    return products


# ============================================================
# Demand History Routes
# ============================================================

@router.post("/demand-history", response_model=DemandHistoryResponse, tags=["Demand History"])
async def add_demand_history(
    demand: DemandHistoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Add demand history entry"""
    db_demand = DemandHistory(
        product_id=demand.product_id,
        date=demand.date,
        demand_quantity=demand.demand_quantity,
    )
    db.add(db_demand)
    db.commit()
    db.refresh(db_demand)
    return db_demand

@router.get("/products/{product_id}/demand-history", response_model=List[DemandHistoryResponse], tags=["Demand History"])
async def get_demand_history(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    days: int = Query(180, description="Number of days of history to retrieve")
):
    """Get demand history for a product"""
    cutoff_date = datetime.utcnow() - timedelta(days=days)
    history = db.query(DemandHistory).filter(
        DemandHistory.product_id == product_id,
        DemandHistory.date >= cutoff_date
    ).order_by(DemandHistory.date.desc()).all()
    return history


# ============================================================
# Inventory Movement Routes
# ============================================================

@router.post("/inventory-movements", response_model=InventoryMovementResponse, tags=["Inventory Movements"])
async def add_inventory_movement(
    movement: InventoryMovementCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Add inventory movement"""
    db_movement = InventoryMovement(
        product_id=movement.product_id,
        movement_type=movement.movement_type,
        quantity=movement.quantity,
        reference_type=movement.reference_type,
        reference_id=movement.reference_id,
        movement_date=datetime.utcnow(),
    )
    db.add(db_movement)

    # Update product stock
    product = db.query(Product).filter(Product.id == movement.product_id).first()
    if product:
        if movement.movement_type == "IN":
            product.current_stock += movement.quantity
        elif movement.movement_type == "OUT":
            product.current_stock -= movement.quantity
            if product.current_stock < 0:
                product.current_stock = 0
        elif movement.movement_type == "ADJUSTMENT":
            product.current_stock = movement.quantity

    db.commit()
    db.refresh(db_movement)
    return db_movement

@router.get("/products/{product_id}/movements", response_model=List[InventoryMovementResponse], tags=["Inventory Movements"])
async def get_product_movements(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    limit: int = Query(50, description="Maximum number of movements to return")
):
    """Get inventory movements for a product"""
    movements = db.query(InventoryMovement).filter(
        InventoryMovement.product_id == product_id
    ).order_by(InventoryMovement.movement_date.desc()).limit(limit).all()
    return movements


# ============================================================
# Purchase Order Routes
# ============================================================

class PurchaseOrderItemResponse(BaseModel):
    id: int
    purchase_order_id: int
    product_id: int
    quantity_ordered: int
    quantity_received: int
    unit_price: float
    total_price: float
    product: Optional[ProductResponse] = None

    class Config:
        from_attributes = True

class PurchaseOrderResponse(BaseModel):
    id: int
    order_number: str
    supplier_id: int
    user_id: int
    status: str
    total_amount: float
    expected_delivery: datetime
    actual_delivery: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    supplier: Optional[SupplierResponse] = None
    items: List[PurchaseOrderItemResponse] = []

    class Config:
        from_attributes = True

@router.get("/purchase-orders", response_model=List[PurchaseOrderResponse], tags=["Purchase Orders"])
async def list_purchase_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    status: Optional[str] = None
):
    """List all purchase orders"""
    query = db.query(PurchaseOrder)
    if status:
        query = query.filter(PurchaseOrder.status == status)
    orders = query.order_by(PurchaseOrder.created_at.desc()).all()
    return orders

@router.post("/purchase-orders", response_model=PurchaseOrderResponse, tags=["Purchase Orders"])
async def create_purchase_order(
    order: PurchaseOrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Create a new purchase order"""
    # Generate order number
    order_count = db.query(PurchaseOrder).count() + 1
    order_number = f"PO-{datetime.utcnow().strftime('%Y%m%d')}-{order_count:04d}"

    # Calculate total amount
    total_amount = sum(item["quantity"] * item["unit_price"] for item in order.items)

    db_order = PurchaseOrder(
        order_number=order_number,
        supplier_id=order.supplier_id,
        user_id=current_user.id,
        status="Draft",
        total_amount=total_amount,
        expected_delivery=order.expected_delivery,
    )
    db.add(db_order)
    db.commit()
    db.refresh(db_order)

    # Add items
    for item in order.items:
        db_item = PurchaseOrderItem(
            purchase_order_id=db_order.id,
            product_id=item["product_id"],
            quantity_ordered=item["quantity"],
            unit_price=item["unit_price"],
            total_price=item["quantity"] * item["unit_price"],
        )
        db.add(db_item)

    db.commit()
    db.refresh(db_order)
    return db_order

@router.get("/purchase-orders/{order_id}", response_model=PurchaseOrderResponse, tags=["Purchase Orders"])
async def get_purchase_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get purchase order by ID"""
    order = db.query(PurchaseOrder).filter(PurchaseOrder.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return order

@router.put("/purchase-orders/{order_id}", response_model=PurchaseOrderResponse, tags=["Purchase Orders"])
async def update_purchase_order(
    order_id: int,
    order_update: PurchaseOrderUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Update a purchase order"""
    db_order = db.query(PurchaseOrder).filter(PurchaseOrder.id == order_id).first()
    if not db_order:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    update_data = order_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_order, field, value)

    # If status changed to Delivered, update inventory
    if order_update.status == "Delivered" and db_order.status != "Delivered":
        for item in db_order.items:
            if item.quantity_received < item.quantity_ordered:
                item.quantity_received = item.quantity_ordered
                # Update product stock
                product = db.query(Product).filter(Product.id == item.product_id).first()
                if product:
                    product.current_stock += item.quantity_ordered
                    product.last_restock_date = datetime.utcnow()

                    # Record inventory movement
                    movement = InventoryMovement(
                        product_id=product.id,
                        movement_type="IN",
                        quantity=item.quantity_ordered,
                        reference_type="purchase_order",
                        reference_id=db_order.id,
                        movement_date=datetime.utcnow(),
                    )
                    db.add(movement)

    db.commit()
    db.refresh(db_order)
    return db_order

@router.post("/purchase-orders/{order_id}/receive", tags=["Purchase Orders"])
async def receive_purchase_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Mark purchase order as received and update inventory"""
    db_order = db.query(PurchaseOrder).filter(PurchaseOrder.id == order_id).first()
    if not db_order:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    if db_order.status == "Delivered":
        raise HTTPException(status_code=400, detail="Order already delivered")

    db_order.status = "Delivered"
    db_order.actual_delivery = datetime.utcnow()

    for item in db_order.items:
        if item.quantity_received < item.quantity_ordered:
            item.quantity_received = item.quantity_ordered
            # Update product stock
            product = db.query(Product).filter(Product.id == item.product_id).first()
            if product:
                product.current_stock += item.quantity_ordered
                product.last_restock_date = datetime.utcnow()

                # Record inventory movement
                movement = InventoryMovement(
                    product_id=product.id,
                    movement_type="IN",
                    quantity=item.quantity_ordered,
                    reference_type="purchase_order",
                    reference_id=db_order.id,
                    movement_date=datetime.utcnow(),
                )
                db.add(movement)

    db.commit()
    db.refresh(db_order)
    return {"message": "Order received and inventory updated"}


# ============================================================
# Alert Routes
# ============================================================

@router.get("/alerts", response_model=List[AlertResponse], tags=["Alerts"])
async def list_alerts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    unread_only: bool = False,
    severity: Optional[str] = None
):
    """List all alerts for current user"""
    query = db.query(Alert).filter(Alert.user_id == current_user.id)

    if unread_only:
        query = query.filter(Alert.is_read == False)
    if severity:
        query = query.filter(Alert.severity == severity)

    alerts = query.order_by(Alert.created_at.desc()).all()
    return alerts

@router.put("/alerts/{alert_id}/read", tags=["Alerts"])
async def mark_alert_read(
    alert_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Mark alert as read"""
    alert = db.query(Alert).filter(
        Alert.id == alert_id,
        Alert.user_id == current_user.id
    ).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    alert.is_read = True
    db.commit()
    return {"message": "Alert marked as read"}

@router.put("/alerts/{alert_id}/resolve", tags=["Alerts"])
async def resolve_alert(
    alert_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Resolve an alert"""
    alert = db.query(Alert).filter(
        Alert.id == alert_id,
        Alert.user_id == current_user.id
    ).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    alert.is_read = True
    alert.resolved_at = datetime.utcnow()
    db.commit()
    return {"message": "Alert resolved"}


# ============================================================
# Dashboard Routes
# ============================================================

class DashboardKPIs(BaseModel):
    total_products: int
    total_inventory_value: float
    products_at_risk: int
    products_below_reorder: int
    pending_orders: int
    average_supplier_reliability: float

@router.get("/dashboard/kpis", response_model=DashboardKPIs, tags=["Dashboard"])
async def get_dashboard_kpis(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get dashboard KPI cards"""
    # Total products
    total_products = db.query(Product).count()

    # Total inventory value
    total_inventory_value = db.query(
        func.sum(Product.current_stock * Product.unit_price)
    ).scalar() or 0

    # Products at risk (below minimum stock)
    products_at_risk = db.query(Product).filter(
        Product.current_stock <= Product.minimum_stock
    ).count()

    # Products below reorder level
    products_below_reorder = db.query(Product).filter(
        (Product.current_stock - Product.safety_stock) <= (Product.average_daily_demand * Product.lead_time_days)
    ).count()

    # Pending purchase orders
    pending_orders = db.query(PurchaseOrder).filter(
        PurchaseOrder.status.in_(["Draft", "Pending", "Confirmed", "Shipped"])
    ).count()

    # Average supplier reliability
    avg_reliability = db.query(func.avg(Supplier.reliability_score)).scalar() or 1.0

    return DashboardKPIs(
        total_products=total_products,
        total_inventory_value=float(total_inventory_value),
        products_at_risk=products_at_risk,
        products_below_reorder=products_below_reorder,
        pending_orders=pending_orders,
        average_supplier_reliability=float(avg_reliability)
    )

class InventoryTrendPoint(BaseModel):
    date: str
    total_stock: float
    total_value: float

@router.get("/dashboard/inventory-trend", response_model=List[InventoryTrendPoint], tags=["Dashboard"])
async def get_inventory_trend(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    days: int = Query(30, description="Number of days of trend data")
):
    """Get inventory level trend over time"""
    # Get all inventory movements in the period
    cutoff = datetime.utcnow() - timedelta(days=days)
    movements = db.query(InventoryMovement).filter(
        InventoryMovement.movement_date >= cutoff
    ).order_by(InventoryMovement.movement_date).all()

    # Build daily snapshots
    daily_data = {}
    for movement in movements:
        date_key = movement.movement_date.date().isoformat()
        if date_key not in daily_data:
            daily_data[date_key] = {"stock_change": 0, "value_change": 0}

        product = db.query(Product).filter(Product.id == movement.product_id).first()
        if product:
            if movement.movement_type == "IN":
                daily_data[date_key]["stock_change"] += movement.quantity
                daily_data[date_key]["value_change"] += movement.quantity * product.unit_price
            elif movement.movement_type == "OUT":
                daily_data[date_key]["stock_change"] -= movement.quantity
                daily_data[date_key]["value_change"] -= movement.quantity * product.unit_price

    # Fill in missing days with running totals
    trend = []
    running_stock = 0
    running_value = 0

    for i in range(days):
        date = (datetime.utcnow() - timedelta(days=days - i - 1)).date().isoformat()
        if date in daily_data:
            running_stock += daily_data[date]["stock_change"]
            running_value += daily_data[date]["value_change"]
        trend.append(InventoryTrendPoint(
            date=date,
            total_stock=running_stock,
            total_value=running_value
        ))

    return trend

class RiskDistributionPoint(BaseModel):
    category: str
    count: int

@router.get("/dashboard/risk-distribution", response_model=List[RiskDistributionPoint], tags=["Dashboard"])
async def get_risk_distribution(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get risk category distribution"""
    products = db.query(Product).all()

    risk_counts = {"CRITICAL": 0, "HIGH": 0, "MEDIUM": 0, "LOW": 0}

    for product in products:
        avg_demand = product.average_daily_demand or 1.0
        lead_time = product.lead_time_days
        safety_stock = product.safety_stock or 0
        reorder_point = (avg_demand * lead_time) + safety_stock
        days_until = product.current_stock / avg_demand if avg_demand > 0 else float('inf')

        if days_until <= 0:
            risk = "CRITICAL"
        elif days_until <= lead_time:
            risk = "CRITICAL"
        elif days_until <= lead_time + 3:
            risk = "HIGH"
        elif days_until <= lead_time + 7:
            risk = "MEDIUM"
        else:
            risk = "LOW"

        risk_counts[risk] += 1

    return [
        RiskDistributionPoint(category=k, count=v)
        for k, v in risk_counts.items()
    ]

class SupplierPerformancePoint(BaseModel):
    supplier_name: str
    reliability: float
    avg_delivery_time: float
    products_supplied: int

@router.get("/dashboard/supplier-performance", response_model=List[SupplierPerformancePoint], tags=["Dashboard"])
async def get_supplier_performance(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get supplier performance comparison"""
    suppliers = db.query(Supplier).all()

    result = []
    for supplier in suppliers:
        products_count = db.query(Product).filter(Product.supplier_id == supplier.id).count()
        result.append(SupplierPerformancePoint(
            supplier_name=supplier.name,
            reliability=supplier.reliability_score,
            avg_delivery_time=supplier.average_delivery_time,
            products_supplied=products_count
        ))

    return result

class DemandTrendPoint(BaseModel):
    date: str
    total_demand: int

@router.get("/dashboard/demand-trend", response_model=List[DemandTrendPoint], tags=["Dashboard"])
async def get_demand_trend(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    days: int = Query(30, description="Number of days of trend data")
):
    """Get total demand trend over time"""
    cutoff = datetime.utcnow() - timedelta(days=days)
    history = db.query(DemandHistory).filter(
        DemandHistory.date >= cutoff
    ).order_by(DemandHistory.date).all()

    # Aggregate by date
    daily_demand = {}
    for h in history:
        date_key = h.date.date().isoformat()
        daily_demand[date_key] = daily_demand.get(date_key, 0) + h.demand_quantity

    # Fill missing days
    trend = []
    for i in range(days):
        date = (datetime.utcnow() - timedelta(days=days - i - 1)).date().isoformat()
        trend.append(DemandTrendPoint(
            date=date,
            total_demand=daily_demand.get(date, 0)
        ))

    return trend

class CriticalAlert(BaseModel):
    id: int
    title: str
    description: str
    severity: str
    product_name: Optional[str] = None
    created_at: datetime

@router.get("/dashboard/critical-alerts", response_model=List[CriticalAlert], tags=["Dashboard"])
async def get_critical_alerts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    limit: int = Query(10, description="Maximum number of alerts")
):
    """Get critical alerts for dashboard"""
    alerts = db.query(Alert).filter(
        Alert.user_id == current_user.id,
        Alert.severity.in_(["CRITICAL", "HIGH"]),
        Alert.is_read == False
    ).order_by(Alert.created_at.desc()).limit(limit).all()

    result = []
    for alert in alerts:
        product_name = None
        if alert.product_id:
            product = db.query(Product).filter(Product.id == alert.product_id).first()
            if product:
                product_name = product.name

        result.append(CriticalAlert(
            id=alert.id,
            title=alert.title,
            description=alert.description,
            severity=alert.severity,
            product_name=product_name,
            created_at=alert.created_at
        ))

    return result


# ============================================================
# Forecasting Routes
# ============================================================

class ForecastRequest(BaseModel):
    product_id: int
    horizon_days: int = Field(30, ge=7, le=90)
    model: str = Field("auto", description="arima, exponential_smoothing, or auto")

class ForecastResult(BaseModel):
    historical_dates: List[str]
    historical_demand: List[float]
    test_dates: List[str]
    test_demand: List[float]
    forecast_dates: List[str]
    arima_forecast: List[float]
    exp_forecast: List[float]
    best_model: str
    arima_mae: Optional[float] = None
    exp_mae: Optional[float] = None
    arima_rmse: Optional[float] = None
    exp_rmse: Optional[float] = None
    arima_model_trained: bool
    exp_model_trained: bool
    forecast_horizon: int
    arima_confidence: Optional[dict] = None
    exp_confidence: Optional[dict] = None
    note: str = ""

@router.post("/forecast", response_model=ForecastResult, tags=["Forecasting"])
async def generate_forecast(
    request: ForecastRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Generate demand forecast for a product"""
    product = db.query(Product).filter(Product.id == request.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Get historical demand
    history = db.query(DemandHistory).filter(
        DemandHistory.product_id == request.product_id
    ).order_by(DemandHistory.date).all()

    if not history:
        raise HTTPException(status_code=400, detail="No historical demand data available")

    # Prepare data for forecasting
    import pandas as pd
    df = pd.DataFrame([
        {"date": h.date, "demand_quantity": h.demand_quantity}
        for h in history
    ])

    # Import and use forecasting module
    from .ml.forecasting import DemandForecaster

    forecaster = DemandForecaster(product_id=request.product_id, historical_demand=df)
    result = forecaster.forecast_future(request.horizon_days)

    # Convert timestamps to strings for JSON serialization
    forecast_dates_str = [d.isoformat() if hasattr(d, 'isoformat') else str(d) for d in result["forecast_dates"]]
    historical_dates_str = [d.isoformat() if hasattr(d, 'isoformat') else str(d) for d in result["historical_dates"]]
    test_dates_str = [d.isoformat() if hasattr(d, 'isoformat') else str(d) for d in result.get("test_dates", [])]

    # Save forecast to database
    forecast_record = Forecast(
        product_id=request.product_id,
        user_id=current_user.id,
        horizon_days=request.horizon_days,
        model_used=result["best_model"],
        mape=None,
        rmse=result.get("exp_rmse") or result.get("arima_rmse"),
        mae=result.get("exp_mae") or result.get("arima_mae"),
        forecast_data=json.dumps({
            "forecast_dates": forecast_dates_str,
            "arima_forecast": result["arima_forecast"],
            "exp_forecast": result["exp_forecast"]
        }),
        actual_demand=json.dumps({
            "historical_dates": historical_dates_str,
            "historical_demand": result["historical_demand"]
        })
    )
    db.add(forecast_record)
    db.commit()

    # Update result with string dates for response
    result["forecast_dates"] = forecast_dates_str
    result["historical_dates"] = historical_dates_str
    result["test_dates"] = test_dates_str

    return ForecastResult(**result)


# ============================================================
# Risk Assessment Routes
# ============================================================

class RiskAssessmentResult(BaseModel):
    product_id: int
    product_name: str
    current_inventory: float
    forecasted_daily_demand: float
    supplier_lead_time: int
    reorder_point: float
    days_until_stockout: Optional[float] = None
    risk_category: str
    safety_stock: float
    explanation: str
    is_above_reorder: bool

@router.post("/risk-assessment/{product_id}", response_model=RiskAssessmentResult, tags=["Risk Assessment"])
async def assess_product_risk(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Assess risk for a specific product"""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Get latest forecast or use average daily demand
    forecast = db.query(Forecast).filter(
        Forecast.product_id == product_id
    ).order_by(Forecast.created_at.desc()).first()

    if forecast and forecast.forecast_data:
        try:
            forecast_dict = json.loads(forecast.forecast_data)
            if 'exp_forecast' in forecast_dict and forecast_dict['exp_forecast']:
                forecasted_demand = sum(forecast_dict['exp_forecast']) / len(forecast_dict['exp_forecast'])
            else:
                forecasted_demand = product.average_daily_demand or 1.0
        except:
            forecasted_demand = product.average_daily_demand or 1.0
    else:
        forecasted_demand = product.average_daily_demand or 1.0

    from .ml.risk_prediction import InventoryRiskAssessor

    assessor = InventoryRiskAssessor(product, forecasted_demand)
    result = assessor.to_dict()

    # Save risk assessment
    risk_record = RiskAssessment(
        product_id=product.id,
        user_id=current_user.id,
        current_stock=product.current_stock,
        forecasted_daily_demand=forecasted_demand,
        lead_time_days=product.lead_time_days,
        safety_stock=product.safety_stock or 0.0,
        reorder_point=result["reorder_point"],
        days_until_stockout=result["days_until_stockout"],
        risk_category=result["risk_category"],
        explanation=result["explanation"]
    )
    db.add(risk_record)
    db.commit()

    return RiskAssessmentResult(**result)

@router.get("/risk-assessments", response_model=List[RiskAssessmentResult], tags=["Risk Assessment"])
async def get_all_risk_assessments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get risk assessments for all products at risk"""
    from .ml.risk_prediction import RiskPredictionEngine

    assessments = RiskPredictionEngine.assess_all_products_at_risk(db)
    return [RiskAssessmentResult(**a) for a in assessments]


# ============================================================
# Reorder Recommendation Routes
# ============================================================

class ReorderRecommendation(BaseModel):
    product_id: int
    product_name: str
    product_sku: str
    current_stock: float
    incoming_orders: float
    forecasted_daily_demand: float
    lead_time_days: int
    safety_stock: float
    reorder_point: float
    days_until_stockout: Optional[float] = None
    is_above_reorder: bool
    recommended_order_quantity: float
    estimated_cost: float
    inventory_coverage_days: Optional[float] = None
    urgency_level: str
    explanation: str

@router.get("/reorder-recommendations", response_model=List[ReorderRecommendation], tags=["Reorder Recommendations"])
async def get_reorder_recommendations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    planning_horizon: int = Query(30, description="Planning horizon in days")
):
    """Get reorder recommendations for all products"""
    from .ml.reorder_engine import ReorderEngine

    products = db.query(Product).all()

    # Calculate incoming orders per product
    incoming_orders = {}
    pending_pos = db.query(PurchaseOrder).filter(
        PurchaseOrder.status.in_(["Pending", "Confirmed", "Shipped"])
    ).all()

    for po in pending_pos:
        for item in po.items:
            remaining = item.quantity_ordered - item.quantity_received
            if remaining > 0:
                incoming_orders[item.product_id] = incoming_orders.get(item.product_id, 0) + remaining

    engine = ReorderEngine(planning_horizon_days=planning_horizon)
    recommendations = engine.generate_recommendations(products, db, incoming_orders)

    return [ReorderRecommendation(**r) for r in recommendations]


# ============================================================
# Alternative Supplier Routes
# ============================================================

class AlternativeSupplier(BaseModel):
    supplier_id: int
    supplier_name: str
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    reliability_score: float
    average_delivery_time: float
    promised_lead_time: float
    price_difference: float  # vs current supplier
    explanation: str

@router.get("/products/{product_id}/alternative-suppliers", response_model=List[AlternativeSupplier], tags=["Alternative Suppliers"])
async def get_alternative_suppliers(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get alternative suppliers for a product"""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    current_supplier = product.supplier
    if not current_supplier:
        return []

    # Find other suppliers that supply the same category
    category = product.category
    alternative_suppliers = db.query(Supplier).filter(
        Supplier.id != current_supplier.id
    ).all()

    result = []
    for supplier in alternative_suppliers:
        # Check if supplier has products in same category
        supplied_products = db.query(Product).filter(
            Product.supplier_id == supplier.id,
            Product.category == category
        ).count()

        if supplied_products > 0:
            price_diff = 0.0  # In real implementation, compare average prices
            result.append(AlternativeSupplier(
                supplier_id=supplier.id,
                supplier_name=supplier.name,
                contact_email=supplier.contact_email,
                contact_phone=supplier.contact_phone,
                reliability_score=supplier.reliability_score,
                average_delivery_time=supplier.average_delivery_time,
                promised_lead_time=supplier.promised_lead_time,
                price_difference=price_diff,
                explanation=f"Supplies {supplied_products} products in {category} category. "
                    f"Reliability: {supplier.reliability_score:.0%}, "
                    f"Avg lead time: {supplier.average_delivery_time:.1f} days"
            ))

    # Sort by reliability (highest first)
    result.sort(key=lambda x: x.reliability_score, reverse=True)
    return result