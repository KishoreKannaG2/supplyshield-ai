import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { ReorderRecommendation } from '../types/api';
import {
  ShoppingCart,
  AlertTriangle,
  TrendingUp,
  Clock,
  DollarSign,
  Package,
  RefreshCw,
  Download,
  Plus,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';

const URGENCY_COLORS = {
  IMMEDIATE: { bg: 'bg-red-50', text: 'text-red-800', border: 'border-red-500', iconBg: 'bg-red-100', iconColor: 'text-red-600' },
  URGENT: { bg: 'bg-orange-50', text: 'text-orange-800', border: 'border-orange-500', iconBg: 'bg-orange-100', iconColor: 'text-orange-600' },
  SOON: { bg: 'bg-yellow-50', text: 'text-yellow-800', border: 'border-yellow-500', iconBg: 'bg-yellow-100', iconColor: 'text-yellow-600' },
  PLANNED: { bg: 'bg-green-50', text: 'text-green-800', border: 'border-green-500', iconBg: 'bg-green-100', iconColor: 'text-green-600' },
};

const URGENCY_ORDER = ['IMMEDIATE', 'URGENT', 'SOON', 'PLANNED'];

export default function ReorderRecommendations() {
  const [recommendations, setRecommendations] = useState<ReorderRecommendation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [planningHorizon, setPlanningHorizon] = useState(30);
  const [selectedItems, setSelectedItems] = useState<number[]>([]);

  useEffect(() => {
    fetchRecommendations();
  }, [planningHorizon]);

  const fetchRecommendations = async () => {
    try {
      setIsLoading(true);
      const response = await api.get(`/reorder-recommendations?planning_horizon=${planningHorizon}`);
      setRecommendations(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load reorder recommendations');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreatePurchaseOrder = async (rec: ReorderRecommendation) => {
    try {
      // Navigate to purchase orders with pre-filled data
      // For now, just show confirmation
      if (window.confirm(`Create purchase order for ${rec.recommended_order_quantity.toFixed(0)} units of ${rec.product_name} ($${rec.estimated_cost.toFixed(2)})?`)) {
        // In a real implementation, this would create a purchase order
        alert('Purchase order creation would be implemented here. Navigate to Purchase Orders page to create manually.');
      }
    } catch (err) {
      alert('Failed to create purchase order');
    }
  };

  const toggleSelection = (productId: number) => {
    setSelectedItems(prev =>
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedItems.length === recommendations.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(recommendations.map(r => r.product_id));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reorder Recommendations</h1>
          <p className="text-gray-500 mt-1">Smart ordering based on demand forecasts and inventory levels</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600">Planning Horizon:</label>
            <select
              value={planningHorizon}
              onChange={(e) => setPlanningHorizon(parseInt(e.target.value))}
              className="input w-auto"
            >
              <option value={7}>7 Days</option>
              <option value={14}>14 Days</option>
              <option value={30}>30 Days</option>
              <option value={60}>60 Days</option>
              <option value={90}>90 Days</option>
            </select>
          </div>
          <button className="btn-secondary" onClick={fetchRecommendations}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
          <button className="btn-primary">
            <Download className="w-4 h-4 mr-2" />
            Export
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="kpi-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Recommendations</p>
              <p className="text-3xl font-bold text-gray-900">{recommendations.length}</p>
            </div>
            <div className="p-3 rounded-xl bg-blue-100">
              <ShoppingCart className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Immediate Action</p>
              <p className="text-3xl font-bold text-gray-900">
                {recommendations.filter(r => r.urgency_level === 'IMMEDIATE').length}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-red-100">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Est. Cost</p>
              <p className="text-3xl font-bold text-gray-900">
                ${recommendations.reduce((sum, r) => sum + r.estimated_cost, 0).toLocaleString(undefined, { minimumFractionDigits: 0 })}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-green-100">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Units</p>
              <p className="text-3xl font-bold text-gray-900">
                {recommendations.reduce((sum, r) => sum + r.recommended_order_quantity, 0).toLocaleString()}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-purple-100">
              <Package className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Urgency Summary */}
      <div className="card p-4">
        <h3 className="text-sm font-medium text-gray-900 mb-3">Urgency Breakdown</h3>
        <div className="flex flex-wrap gap-4">
          {URGENCY_ORDER.map((urgency) => {
            const colors = URGENCY_COLORS[urgency as keyof typeof URGENCY_COLORS];
            const count = recommendations.filter(r => r.urgency_level === urgency).length;
            return (
              <div key={urgency} className={`flex items-center gap-2 px-3 py-2 rounded-lg ${colors.bg} ${colors.border}`}>
                <div className={`w-2 h-2 rounded-full ${colors.iconBg.replace('bg-', '').replace('100', '500')}`} />
                <span className={`text-sm font-medium ${colors.text}`}>
                  {urgency}: {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recommendations Table */}
      <div className="table-container">
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary-500 border-t-transparent mx-auto" />
            <p className="mt-2 text-gray-500">Loading recommendations...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-500">
            <p>{error}</p>
            <button onClick={fetchRecommendations} className="btn-primary mt-4">Retry</button>
          </div>
        ) : recommendations.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <ShoppingCart className="w-12 h-12 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-1">No reorder recommendations</h3>
            <p>All products have sufficient inventory for the selected planning horizon</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="table-header">
                    <th className="table-cell w-12">
                      <input
                        type="checkbox"
                        checked={selectedItems.length === recommendations.length && recommendations.length > 0}
                        onChange={toggleSelectAll}
                        className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                    </th>
                    <th className="table-cell">Product</th>
                    <th className="table-cell">Current Stock</th>
                    <th className="table-cell">Incoming</th>
                    <th className="table-cell">Forecasted Demand</th>
                    <th className="table-cell">Reorder Point</th>
                    <th className="table-cell">Days Until Stockout</th>
                    <th className="table-cell">Urgency</th>
                    <th className="table-cell">Recommended Qty</th>
                    <th className="table-cell">Est. Cost</th>
                    <th className="table-cell">Coverage</th>
                    <th className="table-cell">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recommendations.map((rec) => {
                    const colors = URGENCY_COLORS[rec.urgency_level as keyof typeof URGENCY_COLORS];
                    return (
                      <tr key={rec.product_id} className="table-row">
                        <td className="table-cell">
                          <input
                            type="checkbox"
                            checked={selectedItems.includes(rec.product_id)}
                            onChange={() => toggleSelection(rec.product_id)}
                            className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                          />
                        </td>
                        <td className="table-cell">
                          <Link to={`/products/${rec.product_id}`} className="font-medium text-gray-900 hover:text-primary-600">
                            {rec.product_name}
                          </Link>
                          <p className="text-xs text-gray-500 font-mono">{rec.product_sku}</p>
                        </td>
                        <td className="table-cell font-medium">
                          {rec.current_stock.toLocaleString()}
                        </td>
                        <td className="table-cell">
                          {rec.incoming_orders > 0 ? (
                            <span className="text-green-600 font-medium">+{rec.incoming_orders.toLocaleString()}</span>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        <td className="table-cell">
                          {rec.forecasted_daily_demand.toFixed(1)}/day
                        </td>
                        <td className="table-cell font-medium">
                          {rec.reorder_point.toFixed(1)}
                        </td>
                        <td className="table-cell">
                          {rec.days_until_stockout === null || rec.days_until_stockout === Infinity
                            ? '∞'
                            : rec.days_until_stockout.toFixed(1)}
                        </td>
                        <td className="table-cell">
                          <span className={`badge ${colors.bg.replace('bg-', '').replace('50', '100')} ${colors.text}`}>
                            {rec.urgency_level}
                          </span>
                        </td>
                        <td className="table-cell font-bold text-gray-900">
                          {rec.recommended_order_quantity.toLocaleString()}
                        </td>
                        <td className="table-cell font-medium text-green-600">
                          ${rec.estimated_cost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="table-cell">
                          {rec.inventory_coverage_days === null || rec.inventory_coverage_days === Infinity
                            ? '∞'
                            : rec.inventory_coverage_days.toFixed(1)} days
                        </td>
                        <td className="table-cell">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleCreatePurchaseOrder(rec)}
                              className="btn-primary text-sm px-3 py-1.5"
                            >
                              <Plus className="w-4 h-4 mr-1" />
                              Order
                            </button>
                            <Link
                              to={`/products/${rec.product_id}`}
                              className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
                              title="View product"
                            >
                              <ExternalLink className="w-5 h-5" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {selectedItems.length > 0 && (
              <div className="p-4 border-t border-dashboard-border bg-blue-50">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-900">
                    {selectedItems.length} product(s) selected
                  </span>
                  <button className="btn-primary">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Purchase Orders
                  </button>
                </div>
              </div>
            )}

            <div className="p-4 border-t border-dashboard-border">
              <p className="text-sm text-gray-500">
                Showing {recommendations.length} recommendation(s)
              </p>
            </div>
          </>
        )}
      </div>

      {/* Explanation */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">How Recommendations Are Calculated</h3>
        <div className="space-y-3 text-sm text-gray-600">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Reorder Point</p>
              <p>Calculated as (Average Daily Demand × Lead Time) + Safety Stock. This is the inventory level at which a new order should be placed.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0">
              <Package className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Recommended Quantity</p>
              <p>Based on forecasted demand during the planning horizon, plus safety buffer, minus current stock and incoming orders.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0">
              <Clock className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Urgency Levels</p>
              <p>IMMEDIATE: Stockout already occurred or imminent. URGENT: 1-3 days until stockout. SOON: 4-7 days. PLANNED: 8+ days of coverage.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center flex-shrink-0">
              <DollarSign className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Inventory Coverage</p>
              <p>Estimated days of inventory after the recommended order arrives, based on forecasted daily demand.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}