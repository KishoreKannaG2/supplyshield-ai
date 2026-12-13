# SupplyShield AI - Inventory Risk Prediction Module

"""
Inventory risk assessment engine that calculates stockout risk based on:
- Current inventory levels
- Forecasted daily demand
- Supplier lead times
- Safety stock levels

Uses explainable business logic with clear calculations.
"""

import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from typing import Optional, Dict, Any, Tuple, List
from fastapi import HTTPException


class InventoryRiskAssessor:
    """
    A class to assess inventory risk and predict stockout probability.
    """

    def __init__(
        self,
        product: object,  # Product model instance
        forecasted_daily_demand: float,
        lead_time_days: Optional[float] = None
    ):
        """
        Initialize the risk assessor.

        Args:
            product: Product model instance with inventory data
            forecasted_daily_demand: Forecasted average daily demand
            lead_time_days: Supplier lead time in days (uses product lead time if None)
        """
        self.product = product
        self.forecasted_daily_demand = forecasted_daily_demand
        self.lead_time_days = lead_time_days or product.lead_time_days
        self.current_stock = product.current_stock
        self.safety_stock = product.safety_stock or 0.0

        # Calculate derived values
        self.reorder_point = self._calculate_reorder_point()
        self.days_until_stockout = self._calculate_days_until_stockout()
        self.risk_category = self._determine_risk_category()
        self.explanation = self._generate_explanation()

    def _calculate_average_daily_usage(self) -> float:
        """
        Calculate average daily usage from forecasted demand.

        Returns:
            Average daily usage rate
        """
        if self.forecasted_daily_demand > 0:
            return self.forecasted_daily_demand
        elif self.product.average_daily_demand > 0:
            return self.product.average_daily_demand
        else:
            # Fallback: estimate from historical data would go here
            return 1.0  # default fallback

    def _calculate_reorder_point(self) -> float:
        """
        Calculate the reorder point using the formula:
        Reorder Point = (Average Daily Usage × Lead Time) + Safety Stock

        Returns:
            Reorder point value
        """
        avg_daily_usage = self._calculate_average_daily_usage()
        reorder_point = (avg_daily_usage * self.lead_time_days) + self.safety_stock
        return max(0.0, reorder_point)

    def _calculate_days_until_stockout(self) -> float:
        """
        Calculate days until stockout using the formula:
        Days Until Stockout = Current Stock / Forecasted Average Daily Demand

        Returns:
            Days until stockout (can be negative if already stocked out)
        """
        if self.forecasted_daily_demand > 0:
            days = self.current_stock / self.forecasted_daily_demand
        elif self.current_stock > 0 and self.forecasted_daily_demand == 0:
            days = float('inf')  # No demand, stock will never deplete
        else:
            days = float('inf') if self.current_stock >= 0 else float('-inf')

        return max(0.0, days) if not np.isinf(days) else days

    def _determine_risk_category(self) -> str:
        """
        Determine risk category based on stockout risk.

        Risk categories:
        - CRITICAL: Expected stockout before replenishment can arrive
        - HIGH: Inventory dangerously close to reorder threshold
        - MEDIUM: Inventory requires monitoring
        - LOW: Inventory is currently healthy

        Decision logic:
        - If days_until_stockout < lead_time_days: CRITICAL
        - If days_until_stockout < lead_time_days + 3: HIGH
        - If days_until_stockout < lead_time_days + 7: MEDIUM
        - Otherwise: LOW
        """
        days_until = self.days_until_stockout
        lead_time = self.lead_time_days

        # If already below or at reorder point, it's at least HIGH
        if self.current_stock <= self.reorder_point:
            if days_until <= 0:
                return "CRITICAL"
            elif days_until <= lead_time:
                return "CRITICAL"
            elif days_until <= lead_time + 3:
                return "HIGH"
            elif days_until <= lead_time + 7:
                return "MEDIUM"
            else:
                return "LOW"

        # If above reorder point, check days until stockout
        if days_until <= 0:
            return "CRITICAL"
        elif days_until <= lead_time:
            return "CRITICAL"
        elif days_until <= lead_time + 3:
            return "HIGH"
        elif days_until <= lead_time + 7:
            return "MEDIUM"
        else:
            return "LOW"

    def _generate_explanation(self) -> str:
        """
        Generate a human-readable explanation of why the product was flagged.

        Returns:
            Explanation string
        """
        parts = []

        # Current stock info
        parts.append(f"Current inventory: {self.current_stock:.2f}")

        # Reorder point
        parts.append(f"Reorder point: {self.reorder_point:.2f}")

        # Days until stockout
        days = self.days_until_stockout
        if np.isinf(days):
            parts.append(f"Days until stockout: infinite (no predicted demand)")
        else:
            parts.append(f"Estimated days until stockout: {days:.1f}")

        # Lead time
        parts.append(f"Supplier lead time: {self.lead_time_days} days")

        # Risk category with reasoning
        parts.append(f"Risk category: {self.risk_category}")

        # Additional context
        if self.current_stock <= self.reorder_point:
            parts.append(
                f"Inventory is at or below the reorder point of {self.reorder_point:.2f}. "
                f"Immediate action recommended."
            )
        elif days <= 0:
            parts.append(
                f"Stockout already occurred or imminent despite being above reorder point. "
                f"Investigate immediately."
            )
        elif self.risk_category == "CRITICAL":
            parts.append(
                f"Stockout expected within {days:.1f} days, which is before the "
                f"{self.lead_time_days}-day lead time can replenish inventory."
            )
        elif self.risk_category == "HIGH":
            parts.append(
                f"Inventory is dangerously close to depletion. "
                f"Consider expedited reorder within {days:.1f} days."
            )
        elif self.risk_category == "MEDIUM":
            parts.append(
                f"Inventory requires monitoring. "
                f"Plan reorder within {days:.1f} days."
            )
        else:
            parts.append(
                f"Inventory is currently healthy with {days:.1f} days of coverage."
            )

        return " | ".join(parts)

    def to_dict(self) -> Dict[str, Any]:
        """
        Convert risk assessment to dictionary for API response.

        Returns:
            Dictionary with all risk assessment data
        """
        return {
            "product_id": self.product.id,
            "product_name": self.product.name,
            "current_inventory": self.current_stock,
            "forecasted_daily_demand": self.forecasted_daily_demand,
            "supplier_lead_time": self.lead_time_days,
            "reorder_point": self.reorder_point,
            "days_until_stockout": round(self.days_until_stockout, 2) if not np.isinf(self.days_until_stockout) else None,
            "risk_category": self.risk_category,
            "safety_stock": self.safety_stock,
            "explanation": self.explanation,
            "is_above_reorder": self.current_stock > self.reorder_point,
        }


class RiskPredictionEngine:
    """
    Engine to perform risk assessments for multiple products.
    """

    @staticmethod
    def assess_product_risk(
        product_id: int,
        db_session,
        forecasted_daily_demand: float,
        lead_time_days: Optional[float] = None
    ) -> Dict[str, Any]:
        """
        Assess risk for a specific product.

        Args:
            product_id: Product ID to assess
            db_session: Database session
            forecasted_daily_demand: Forecasted average daily demand
            lead_time_days: Optional lead time override

        Returns:
            Dictionary with risk assessment data
        """
        from ..database import Product  # Import here to avoid circular imports

        product = db_session.query(Product).filter(Product.id == product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail="Product not found")

        assessor = InventoryRiskAssessor(product, forecasted_daily_demand, lead_time_days)
        return assessor.to_dict()

    @staticmethod
    def assess_all_products_at_risk(db_session) -> List[Dict[str, Any]]:
        """
        Assess risk for all products and return those at risk.

        Args:
            db_session: Database session

        Returns:
            List of risk assessment dictionaries for products at risk
        """
        from ..database import Product

        products = db_session.query(Product).all()
        assessments = []

        for product in products:
            # Use product's average daily demand if no forecast available
            forecast_demand = product.average_daily_demand or 1.0

            assessment = InventoryRiskAssessor(product, forecast_demand)
            assessment_dict = assessment.to_dict()

            # Only include products at medium risk or above
            if assessment_dict["risk_category"] in ["MEDIUM", "HIGH", "CRITICAL"]:
                assessments.append(assessment_dict)

        # Sort by risk category (CRITICAL first, then HIGH, then MEDIUM)
        risk_order = {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3}
        assessments.sort(key=lambda x: risk_order.get(x["risk_category"], 99))

        return assessments