// SupplyShield AI - API Types

export interface UserResponse {
  id: number;
  email: string;
  is_active: boolean;
  is_superuser: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: UserResponse;
}

export interface ProductResponse {
  id: number;
  name: string;
  category: string | null;
  sku: string;
  current_stock: number;
  minimum_stock: number;
  maximum_stock: number;
  unit_price: number;
  average_daily_demand: number;
  supplier_id: number | null;
  lead_time_days: number;
  safety_stock: number;
  last_restock_date: string | null;
  created_at: string;
  owner_id: number;
}

export interface ProductCreate {
  name: string;
  category?: string;
  sku: string;
  current_stock: number;
  minimum_stock: number;
  maximum_stock: number;
  unit_price: number;
  average_daily_demand: number;
  supplier_id?: number;
  lead_time_days: number;
  safety_stock: number;
}

export interface SupplierResponse {
  id: number;
  name: string;
  contact_email: string | null;
  contact_phone: string | null;
  average_delivery_time: number;
  promised_lead_time: number;
  reliability_score: number;
  created_at: string;
  owner_id: number;
}

export interface SupplierCreate {
  name: string;
  contact_email?: string;
  contact_phone?: string;
  average_delivery_time: number;
  promised_lead_time: number;
  reliability_score: number;
}

export interface DemandHistoryResponse {
  id: number;
  product_id: number;
  date: string;
  demand_quantity: number;
  created_at: string;
}

export interface InventoryMovementResponse {
  id: number;
  product_id: number;
  movement_type: string;
  quantity: number;
  reference_type: string | null;
  reference_id: number | null;
  movement_date: string;
}

export interface AlertResponse {
  id: number;
  user_id: number;
  product_id: number | null;
  title: string;
  description: string;
  severity: string;
  is_read: boolean;
  created_at: string;
  resolved_at: string | null;
}

export interface DashboardKPIs {
  total_products: number;
  total_inventory_value: number;
  products_at_risk: number;
  products_below_reorder: number;
  pending_orders: number;
  average_supplier_reliability: number;
}

export interface InventoryTrendPoint {
  date: string;
  total_stock: number;
  total_value: number;
}

export interface RiskDistributionPoint {
  category: string;
  count: number;
}

export interface SupplierPerformancePoint {
  supplier_name: string;
  reliability: number;
  avg_delivery_time: number;
  products_supplied: number;
}

export interface DemandTrendPoint {
  date: string;
  total_demand: number;
}

export interface CriticalAlert {
  id: number;
  title: string;
  description: string;
  severity: string;
  product_name: string | null;
  created_at: string;
}

export interface ForecastResult {
  historical_dates: string[];
  historical_demand: number[];
  test_dates: string[];
  test_demand: number[];
  forecast_dates: string[];
  arima_forecast: number[];
  exp_forecast: number[];
  best_model: string;
  arima_mae: number | null;
  exp_mae: number | null;
  arima_rmse: number | null;
  exp_rmse: number | null;
  arima_model_trained: boolean;
  exp_model_trained: boolean;
  forecast_horizon: number;
  arima_confidence: { lower: number[]; upper: number[] } | null;
  exp_confidence: { lower: number[]; upper: number[] } | null;
  note: string;
}

export interface RiskAssessmentResult {
  product_id: number;
  product_name: string;
  current_inventory: number;
  forecasted_daily_demand: number;
  supplier_lead_time: number;
  reorder_point: number;
  days_until_stockout: number | null;
  risk_category: string;
  safety_stock: number;
  explanation: string;
  is_above_reorder: boolean;
}

export interface ReorderRecommendation {
  product_id: number;
  product_name: string;
  product_sku: string;
  current_stock: number;
  incoming_orders: number;
  forecasted_daily_demand: number;
  lead_time_days: number;
  safety_stock: number;
  reorder_point: number;
  days_until_stockout: number | null;
  is_above_reorder: boolean;
  recommended_order_quantity: number;
  estimated_cost: number;
  inventory_coverage_days: number | null;
  urgency_level: string;
  explanation: string;
}

export interface AlternativeSupplier {
  supplier_id: number;
  supplier_name: string;
  contact_email: string | null;
  contact_phone: string | null;
  reliability_score: number;
  average_delivery_time: number;
  promised_lead_time: number;
  price_difference: number;
  explanation: string;
}

export interface PurchaseOrderItemResponse {
  id: number;
  purchase_order_id: number;
  product_id: number;
  quantity_ordered: number;
  quantity_received: number;
  unit_price: number;
  total_price: number;
  product?: ProductResponse;
}

export interface PurchaseOrderResponse {
  id: number;
  order_number: string;
  supplier_id: number;
  user_id: number;
  status: string;
  total_amount: number;
  expected_delivery: string;
  actual_delivery: string | null;
  created_at: string;
  updated_at: string;
  supplier?: SupplierResponse;
  items: PurchaseOrderItemResponse[];
}

export interface PurchaseOrderCreate {
  supplier_id: number;
  expected_delivery: string;
  items: {
    product_id: number;
    quantity: number;
    unit_price: number;
  }[];
}