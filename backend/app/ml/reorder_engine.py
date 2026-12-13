# SupplyShield AI - Reorder Recommendation Engine

"""
Smart reorder recommendation engine that calculates optimal order quantities
based on demand forecasts, current inventory, and safety stock levels.
"""

import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional


class ReorderEngine:
    """
    Smart reorder recommendation engine for supply chain inventory management.
    """

    def __init__(self, planning_horizon_days: int = 30):
        """
        Initialize the reorder engine.

        Args:
            planning_horizon_days: Number of days to plan for (default: 30)
        """
        self.planning_horizon_days = planning_horizon_days

    def calculate_reorder_recommendation(
        self,
        product: object,  # Product model instance
        forecasted_demand: float,
        incoming_orders: float = 0.0,
        forecast_data: Optional[Dict] = None
    ) -> Dict[str, Any]:
        """
        Calculate reorder recommendation for a product.

        Args:
            product: Product model instance
            forecasted_demand: Forecasted average daily demand
            incoming_orders: Quantity of items on existing purchase orders
            forecast_data: Optional forecast data for horizon-based planning

        Returns:
            Dictionary with reorder recommendations
        """
        # Get product attributes with defaults
        current_stock = product.current_stock
        safety_stock = product.safety_stock or 0.0
        lead_time_days = product.lead_time_days
        unit_price = product.unit_price

        # Calculate key metrics
        avg_daily_demand = forecasted_demand or product.average_daily_demand or 1.0

        # Reorder Point = (Average Daily Demand × Lead Time) + Safety Stock
        reorder_point = (avg_daily_demand * lead_time_days) + safety_stock

        # Calculate demand during planning horizon
        horizon_demand = avg_daily_demand * self.planning_horizon_days

        # Days until stockout
        days_until_stockout = (
            (current_stock - incoming_orders) / avg_daily_demand
            if avg_daily_demand > 0 else float('inf')
        )
        days_until_stockout = max(0.0, days_until_stockout) if not np.isinf(days_until_stockout) else float('inf')

        # Determine if reordering is needed
        is_above_reorder = current_stock - incoming_orders > reorder_point

        # Calculate recommended order quantity
        recommended_quantity = self._calculate_order_quantity(
            current_stock, incoming_orders, horizon_demand, safety_stock
        )

        # Calculate inventory coverage
        total_available = current_stock + recommended_quantity - incoming_orders
        inventory_coverage_days = total_available / avg_daily_demand if avg_daily_demand > 0 else float('inf')

        # Determine urgency level
        urgency = self._determine_urgency(days_until_stockout, reorder_point, current_stock)

        # Generate explanation
        explanation = self._generate_explanation(
            product, current_stock, incoming_orders, reorder_point,
            days_until_stockout, recommended_quantity, urgency
        )

        return {
            "product_id": product.id,
            "product_name": product.name,
            "product_sku": product.sku,
            "current_stock": current_stock,
            "incoming_orders": incoming_orders,
            "forecasted_daily_demand": avg_daily_demand,
            "lead_time_days": lead_time_days,
            "safety_stock": safety_stock,
            "reorder_point": reorder_point,
            "days_until_stockout": round(days_until_stockout, 2) if not np.isinf(days_until_stockout) else None,
            "is_above_reorder": is_above_reorder,
            "recommended_order_quantity": max(0, recommended_quantity),
            "estimated_cost": max(0, recommended_quantity) * unit_price,
            "inventory_coverage_days": round(inventory_coverage_days, 2) if not np.isinf(inventory_coverage_days) else None,
            "urgency_level": urgency,
            "explanation": explanation,
        }

    def _calculate_order_quantity(
        self,
        current_stock: float,
        incoming_orders: float,
        horizon_demand: float,
        safety_stock: float
    ) -> float:
        """
        Calculate recommended order quantity.

        Args:
            current_stock: Current inventory level
            incoming_orders: Quantity on existing orders
            horizon_demand: Demand during planning horizon
            safety_stock: Safety stock level

        Returns:
            Recommended order quantity (non-negative)
        """
        # Calculate demand during lead time plus safety buffer
        demand_during_lead_time = (
            self.planning_horizon_days * self.planning_horizon_days * 0.2  # Simplified: 20% of horizon
        )

        # Base order quantity = horizon demand + safety buffer - current stock - incoming
        # Add extra buffer for demand uncertainty (10% of horizon demand)
        safety_buffer = horizon_demand * 0.1

        order_quantity = (
            horizon_demand + safety_buffer + safety_stock
            - current_stock - incoming_orders
        )

        return max(0.0, order_quantity)

    def _determine_urgency(
        self,
        days_until_stockout: float,
        reorder_point: float,
        current_stock: float
    ) -> str:
        """
        Determine urgency level for reorder.

        Args:
            days_until_stockout: Days until stockout
            reorder_point: Reorder point threshold
            current_stock: Current inventory level

        Returns:
            Urgency level: "IMMEDIATE", "URGENT", "SOON", or "PLANNED"
        """
        if current_stock <= 0:
            return "IMMEDIATE"

        if np.isinf(days_until_stockout):
            return "PLANNED"

        if days_until_stockout <= 0:
            return "IMMEDIATE"
        elif days_until_stockout <= 1:
            return "URGENT"
        elif days_until_stockout <= 3:
            return "URGENT"
        elif days_until_stockout <= 7:
            return "SOON"
        elif days_until_stockout <= 14:
            return "PLANNED"
        else:
            return "PLANNED"

    def _generate_explanation(
        self,
        product: object,
        current_stock: float,
        incoming_orders: float,
        reorder_point: float,
        days_until_stockout: float,
        recommended_quantity: float,
        urgency: str
    ) -> str:
        """
        Generate explanation for the reorder recommendation.

        Args:
            product: Product model instance
            current_stock: Current inventory level
            incoming_orders: Quantity on existing orders
            reorder_point: Reorder point threshold
            days_until_stockout: Days until stockout
            recommended_quantity: Recommended order quantity
            urgency: Urgency level

        Returns:
            Explanation string
        """
        parts = []

        # Product info
        parts.append(f"Product: {product.name} (SKU: {product.sku})")

        # Current situation
        parts.append(f"Current stock: {current_stock:.2f} units")
        if incoming_orders > 0:
            parts.append(f"Incoming orders: {incoming_orders:.2f} units")

        # Reorder point status
        if current_stock <= reorder_point:
            parts.append(
                f"Stock is at or below reorder point ({reorder_point:.2f}). "
                f"Reorder recommended."
            )
        else:
            parts.append(
                f"Stock is above reorder point ({reorder_point:.2f}). "
                f"Planning for future demand."
            )

        # Days until stockout
        if np.isinf(days_until_stockout):
            parts.append(f"Stockout risk: None detected (sufficient stock)")
        else:
            parts.append(
                f"Stockout risk: {days_until_stockout:.1f} days remaining "
                f"until depletion"
            )

        # Recommended order
        if recommended_quantity > 0:
            parts.append(
                f"Recommended order: {recommended_quantity:.2f} units "
                f"(worth ${recommended_quantity * product.unit_price:.2f})"
            )

            if urgency in ["IMMEDIATE", "URGENT"]:
                parts.append(
                    f"Urgency: {urgency} - Order immediately to avoid stockout."
                )
            elif urgency == "SOON":
                parts.append(
                    f"Urgency: {urgency} - Place order soon to maintain service levels."
                )
            else:
                parts.append(
                    f"Urgency: {urgency} - This can be planned as part of regular ordering."
                )
        else:
            parts.append("Recommended order: 0 units - Current stock is sufficient.")

        return " | ".join(parts)

    def generate_recommendations(
        self,
        products: List[object],
        db_session,
        incoming_orders: Dict[int, float] = None
    ) -> List[Dict[str, Any]]:
        """
        Generate reorder recommendations for multiple products.

        Args:
            products: List of Product model instances
            db_session: Database session
            incoming_orders: Dictionary mapping product_id to incoming order quantity

        Returns:
            List of reorder recommendation dictionaries
        """
        if incoming_orders is None:
            incoming_orders = {}

        recommendations = []

        for product in products:
            # Get forecasted demand for the product
            forecasted_demand = self._get_forecasted_demand(product, db_session)

            # Get incoming orders for this product
            incoming = incoming_orders.get(product.id, 0.0)

            # Generate recommendation
            recommendation = self.calculate_reorder_recommendation(
                product, forecasted_demand, incoming
            )

            # Only include products that need reordering
            if recommendation["recommended_order_quantity"] > 0:
                recommendations.append(recommendation)

        # Sort by urgency
        urgency_order = {"IMMEDIATE": 0, "URGENT": 1, "SOON": 2, "PLANNED": 3}
        recommendations.sort(
            key=lambda x: urgency_order.get(x["urgency_level"], 99)
        )

        return recommendations

    def _get_forecasted_demand(self, product: object, db_session) -> float:
        """
        Get forecasted demand for a product.

        Args:
            product: Product model instance
            db_session: Database session

        Returns:
            Forecasted daily demand
        """
        # Try to get from forecast data
        from ..database import Forecast

        forecast = (
            db_session.query(Forecast)
            .filter(Forecast.product_id == product.id)
            .order_by(Forecast.created_at.desc())
            .first()
        )

        if forecast and forecast.forecast_data:
            # Parse forecast data and calculate average
            try:
                forecast_dict = json.loads(forecast.forecast_data)
                if 'exp_forecast' in forecast_dict:
                    return np.mean(forecast_dict['exp_forecast'])
            except:
                pass

        # Fall back to product's average daily demand
        return product.average_daily_demand or 1.0