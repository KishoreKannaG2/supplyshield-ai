# SupplyShield AI - Demand Forecasting Module

"""
Demand forecasting using ARIMA and Exponential Smoothing.
Handles time-series data with proper chronological train/test splitting.
"""

import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from typing import Tuple, Optional, Dict, Any

# ARIMA
from statsmodels.tsa.arima.model import ARIMA
from statsmodels.tsa.holtwinters import ExponentialSmoothing
from sklearn.metrics import mean_absolute_error, mean_squared_error


class DemandForecaster:
    """
    A class to handle demand forecasting for products using multiple models.
    """

    def __init__(self, product_id: int, historical_demand: pd.DataFrame):
        """
        Initialize the forecaster.

        Args:
            product_id: The product ID
            historical_demand: DataFrame with columns ['date', 'demand_quantity']
                sorted by date ascending
        """
        self.product_id = product_id
        self.historical_demand = historical_demand.sort_values('date').reset_index(drop=True)
        self.model_arima = None
        self.model_exponential = None
        self.arima_order = (5, 1, 0)  # default, will be optimized
        self.forecast_horizon = 30  # default forecast horizon in days

    def prepare_data(self) -> Tuple[pd.Series, int]:
        """
        Prepare and validate the time-series data.

        Returns:
            Tuple of (demand series, number of observations)
        """
        if self.historical_demand.empty:
            raise ValueError("Historical demand data is empty")

        # Extract demand series
        demand_series = self.historical_demand['demand_quantity'].astype(float)

        # Check for sufficient data
        n_obs = len(demand_series)
        if n_obs < 10:
            raise ValueError(
                f"Insufficient historical data: {n_obs} observations. "
                f"Minimum 10 required for any forecasting model."
            )

        # Handle zero demand - if all zeros, return early
        if (demand_series == 0).all():
            return demand_series, n_obs

        # Handle missing values - forward fill then backward fill
        demand_series = demand_series.ffill().bfill()

        return demand_series, n_obs

    def train_arima(self, train_data: pd.Series) -> ARIMA:
        """
        Train ARIMA model on training data.

        Args:
            train_data: Training portion of the demand series

        Returns:
            Trained ARIMA model
        """
        try:
            model = ARIMA(train_data, order=self.arima_order)
            self.model_arima = model.fit()
            return self.model_arima
        except Exception as e:
            # If ARIMA fails (e.g., insufficient data), return None
            print(f"ARIMA training failed: {e}")
            return None

    def train_exponential_smoothing(
        self,
        train_data: pd.Series,
        seasonal: Optional[str] = None,
        trend: str = 'add'
    ) -> ExponentialSmoothing:
        """
        Train Exponential Smoothing model on training data.

        Args:
            train_data: Training portion of the demand series
            seasonal: Seasonal type ('add', 'mul', or None)
            trend: Trend type ('add', 'mul', or None)

        Returns:
            Trained Exponential Smoothing model
        """
        try:
            model = ExponentialSmoothing(
                train_data,
                trend=trend,
                seasonal=seasonal,
                seasonal_periods=min(12, len(train_data) // 2) if seasonal else None
            )
            self.model_exponential = model.fit()
            return self.model_exponential
        except Exception as e:
            print(f"Exponential Smoothing training failed: {e}")
            return None

    def forecast_arima(self, steps: int, train_length: int) -> Tuple[pd.Series, pd.Series, pd.Series]:
        """
        Generate ARIMA forecast.

        Args:
            steps: Number of steps to forecast
            train_length: Length of training data

        Returns:
            Tuple of (forecast, lower_ci, upper_ci)
        """
        if self.model_arima is None:
            raise ValueError("ARIMA model not trained yet")

        # Use get_forecast for out-of-sample predictions
        forecast_result = self.model_arima.get_forecast(steps=steps)
        forecast = forecast_result.predicted_mean
        ci = forecast_result.conf_int()
        lower_ci = ci.iloc[:, 0]
        upper_ci = ci.iloc[:, 1]

        return forecast, lower_ci, upper_ci

    def forecast_exponential_smoothing(self, steps: int, train_length: int) -> Tuple[pd.Series, pd.Series, pd.Series]:
        """
        Generate Exponential Smoothing forecast.

        Args:
            steps: Number of steps to forecast
            train_length: Length of training data

        Returns:
            Tuple of (forecast, lower_ci, upper_ci)
        """
        if self.model_exponential is None:
            raise ValueError("Exponential Smoothing model not trained yet")

        # Use predict for out-of-sample predictions
        forecast = self.model_exponential.predict(
            start=train_length,
            end=train_length + steps - 1
        )

        # For confidence intervals, we'll use a simple approximation
        # based on the model's residuals
        residuals = self.model_exponential.resid
        if len(residuals) > 0:
            residual_std = np.std(residuals)
            # Simple approximate confidence intervals
            z_score = 1.96  # 95% confidence
            margin = z_score * residual_std
            lower_ci = forecast - margin
            upper_ci = forecast + margin
        else:
            lower_ci = forecast * 0.9
            upper_ci = forecast * 1.1

        return forecast, lower_ci, upper_ci

    def evaluate_models(
        self,
        train_data: pd.Series,
        test_data: pd.Series
    ) -> Dict[str, Dict[str, float]]:
        """
        Evaluate both models using chronological validation (train/test split).

        Args:
            train_data: Training portion
            test_data: Test portion (future data)

        Returns:
            Dictionary with MAE and RMSE for each model
        """
        results = {}

        # Train and forecast ARIMA
        arima_model = self.train_arima(train_data)
        if arima_model is not None:
            arima_forecast, _, _ = self.forecast_arima(len(test_data), len(train_data))
            arima_mae = mean_absolute_error(test_data, arima_forecast)
            arima_rmse = np.sqrt(mean_squared_error(test_data, arima_forecast))
            results['arima'] = {
                'mae': float(arima_mae),
                'rmse': float(arima_rmse),
                'model_trained': True
            }
        else:
            results['arima'] = {
                'mae': float('inf'),
                'rmse': float('inf'),
                'model_trained': False
            }

        # Train and forecast Exponential Smoothing
        exp_model = self.train_exponential_smoothing(train_data)
        if exp_model is not None:
            exp_forecast, _, _ = self.forecast_exponential_smoothing(len(test_data), len(train_data))
            exp_mae = mean_absolute_error(test_data, exp_forecast)
            exp_rmse = np.sqrt(mean_squared_error(test_data, exp_forecast))
            results['exponential_smoothing'] = {
                'mae': float(exp_mae),
                'rmse': float(exp_rmse),
                'model_trained': True
            }
        else:
            results['exponential_smoothing'] = {
                'mae': float('inf'),
                'rmse': float('inf'),
                'model_trained': False
            }

        return results

    def select_best_model(self, results: Dict[str, Dict[str, float]]) -> str:
        """
        Select the better-performing model based on MAE and RMSE.

        Args:
            results: Evaluation results from evaluate_models

        Returns:
            Name of the better model ('arima' or 'exponential_smoothing')
        """
        arima_mae = results.get('arima', {}).get('mae', float('inf'))
        arima_rmse = results.get('arima', {}).get('rmse', float('inf'))
        exp_mae = results.get('exponential_smoothing', {}).get('mae', float('inf'))
        exp_rmse = results.get('exponential_smoothing', {}).get('rmse', float('inf'))

        # Compare using MAE first, then RMSE as tiebreaker
        if arima_mae < exp_mae:
            return 'arima'
        elif exp_mae < arima_mae:
            return 'exponential_smoothing'
        elif arima_rmse < exp_rmse:
            return 'arima'
        else:
            return 'exponential_smoothing'

    def forecast_future(self, horizon: int = 30) -> Dict[str, Any]:
        """
        Generate forecasts for the specified horizon.

        Args:
            horizon: Number of days to forecast (7, 14, or 30)

        Returns:
            Dictionary with forecast results including:
                - historical_dates: Dates of historical data
                - historical_demand: Historical demand values
                - forecast_dates: Dates of forecasted values
                - arima_forecast: ARIMA forecast values
                - exp_forecast: Exponential Smoothing forecast values
                - best_model: The selected better model
                - arima_mae: ARIMA MAE (if trained)
                - exp_mae: Exponential Smoothing MAE (if trained)
                - confidence_intervals: Confidence intervals
        """
        # Prepare data
        demand_series, n_obs = self.prepare_data()

        # If all demand is zero, return early
        if (demand_series == 0).all():
            forecast_dates = pd.date_range(
                start=self.historical_demand['date'].max() + timedelta(days=1),
                periods=horizon,
                freq='D'
            )
            return {
                'historical_dates': self.historical_demand['date'].tolist(),
                'historical_demand': demand_series.tolist(),
                'forecast_dates': forecast_dates.tolist(),
                'arima_forecast': [0.0] * horizon,
                'exp_forecast': [0.0] * horizon,
                'best_model': 'exponential_smoothing',
                'arima_mae': 0.0,
                'exp_mae': 0.0,
                'confidence_intervals': [({'lower': [0.0] * horizon, 'upper': [0.0] * horizon})],
                'note': 'No forecasting needed - all historical demand is zero'
            }

        # Split data chronologically: last 20% for testing
        split_idx = int(n_obs * 0.8)
        train_data = demand_series.iloc[:split_idx]
        test_data = demand_series.iloc[split_idx:]

        # Evaluate models
        results = self.evaluate_models(train_data, test_data)

        # Select best model
        best_model = self.select_best_model(results)

        # Forecast horizon days
        forecast_steps = min(horizon, len(demand_series) // 2 + 1)
        if forecast_steps < 1:
            forecast_steps = 1

        # Generate forecasts from both models
        arima_forecast = np.full(forecast_steps, np.nan)
        exp_forecast = np.full(forecast_steps, np.nan)
        arima_ci_lower = np.full(forecast_steps, np.nan)
        arima_ci_upper = np.full(forecast_steps, np.nan)
        exp_ci_lower = np.full(forecast_steps, np.nan)
        exp_ci_upper = np.full(forecast_steps, np.nan)

        # ARIMA forecast
        if results['arima']['model_trained']:
            try:
                arima_f, arima_ci_l, arima_ci_u = self.forecast_arima(forecast_steps, split_idx)
                arima_forecast = arima_f.values if hasattr(arima_f, 'values') else np.array(arima_f)
                arima_ci_lower = arima_ci_l
                arima_ci_upper = arima_ci_u
            except Exception as e:
                print(f"ARIMA forecast generation failed: {e}")

        # Exponential Smoothing forecast
        if results['exponential_smoothing']['model_trained']:
            try:
                exp_f, exp_ci_l, exp_ci_u = self.forecast_exponential_smoothing(forecast_steps, split_idx)
                exp_forecast = exp_f.values if hasattr(exp_f, 'values') else np.array(exp_f)
                exp_ci_lower = exp_ci_l
                exp_ci_upper = exp_ci_u
            except Exception as e:
                print(f"Exponential Smoothing forecast generation failed: {e}")

        # Generate forecast dates
        last_date = self.historical_demand['date'].max()
        forecast_dates = pd.date_range(
            start=last_date + timedelta(days=1),
            periods=forecast_steps,
            freq='D'
        )

        # Build result
        result = {
            'historical_dates': self.historical_demand['date'].tolist()[:split_idx],
            'historical_demand': demand_series.iloc[:split_idx].tolist(),
            'test_dates': self.historical_demand['date'].tolist()[split_idx:split_idx + len(test_data)],
            'test_demand': test_data.tolist(),
            'forecast_dates': forecast_dates.tolist(),
            'arima_forecast': arima_forecast.tolist(),
            'exp_forecast': exp_forecast.tolist(),
            'best_model': best_model,
            'arima_mae': results['arima']['mae'] if results['arima']['model_trained'] else None,
            'exp_mae': results['exponential_smoothing']['mae'] if results['exponential_smoothing']['model_trained'] else None,
            'arima_rmse': results['arima']['rmse'] if results['arima']['model_trained'] else None,
            'exp_rmse': results['exponential_smoothing']['rmse'] if results['exponential_smoothing']['model_trained'] else None,
            'arima_model_trained': results['arima']['model_trained'],
            'exp_model_trained': results['exponential_smoothing']['model_trained'],
            'forecast_horizon': forecast_steps,
            'note': '',
        }

        # Add confidence intervals if available
        if results['arima']['model_trained']:
            result['arima_confidence'] = {
                'lower': arima_ci_lower.tolist(),
                'upper': arima_ci_upper.tolist()
            }
        else:
            result['arima_confidence'] = None

        if results['exponential_smoothing']['model_trained']:
            result['exp_confidence'] = {
                'lower': exp_ci_lower.tolist(),
                'upper': exp_ci_upper.tolist()
            }
        else:
            result['exp_confidence'] = None

        return result

    def get_forecast_summary(self, horizon: int = 30) -> str:
        """
        Get a human-readable summary of the forecast results.

        Args:
            horizon: Forecast horizon in days

        Returns:
            Summary string explaining the forecast results
        """
        result = self.forecast_future(horizon)

        lines = []
        lines.append(f"=== Demand Forecast Summary for Product {self.product_id} ===")
        lines.append(f"Forecast horizon: {horizon} days")
        lines.append(f"Best model: {result['best_model']}")
        lines.append("")

        if result['arima_model_trained']:
            lines.append(f"ARIMA Model:")
            lines.append(f"  - MAE: {result['arima_mae']:.2f}" if result['arima_mae'] is not None else "  - MAE: N/A")
            lines.append(f"  - RMSE: {result['arima_rmse']:.2f}" if result['arima_rmse'] is not None else "  - RMSE: N/A")
            lines.append("")

        if result['exp_model_trained']:
            lines.append(f"Exponential Smoothing Model:")
            lines.append(f"  - MAE: {result['exp_mae']:.2f}" if result['exp_mae'] is not None else "  - MAE: N/A")
            lines.append(f"  - RMSE: {result['exp_rmse']:.2f}" if result['exp_rmse'] is not None else "  - RMSE: N/A")
            lines.append("")

        lines.append(f"Forecasted demand (next {result['forecast_horizon']} days):")
        lines.append(f"  - ARIMA: {sum([x for x in result['arima_forecast'] if not np.isnan(x)]):.2f} total")
        lines.append(f"  - Exponential Smoothing: {sum([x for x in result['exp_forecast'] if not np.isnan(x)]):.2f} total")
        lines.append("")

        # Add note if present
        if result.get('note'):
            lines.append(f"Note: {result['note']}")

        return "\n".join(lines)