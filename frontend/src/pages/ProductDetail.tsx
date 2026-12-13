import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import { ProductResponse, InventoryMovementResponse, DemandHistoryResponse } from '../types/api';
import {
  ArrowLeft,
  Edit,
  Trash2,
  Package,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Clock,
  Shield,
  Plus,
  Download,
  RefreshCw,
} from 'lucide-react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<ProductResponse | null>(null);
  const [movements, setMovements] = useState<InventoryMovementResponse[]>([]);
  const [demandHistory, setDemandHistory] = useState<DemandHistoryResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'movements' | 'demand'>('overview');
  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    if (id) {
      fetchProduct();
      fetchMovements();
      fetchDemandHistory();
    }
  }, [id]);

  const fetchProduct = async () => {
    try {
      const response = await api.get(`/products/${id}`);
      setProduct(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load product');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMovements = async () => {
    try {
      const response = await api.get(`/products/${id}/movements?limit=20`);
      setMovements(response.data);
    } catch (err) {
      console.error('Failed to load movements');
    }
  };

  const fetchDemandHistory = async () => {
    try {
      const response = await api.get(`/products/${id}/demand-history?days=90`);
      setDemandHistory(response.data.reverse()); // Reverse to show chronological
    } catch (err) {
      console.error('Failed to load demand history');
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await api.delete(`/products/${id}`);
        navigate('/products');
      } catch (err: any) {
        alert(err.response?.data?.detail || 'Failed to delete product');
      }
    }
  };

  const handleUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    try {
      await api.put(`/products/${id}`, {
        name: formData.get('name'),
        category: formData.get('category') || undefined,
        current_stock: parseFloat(formData.get('current_stock') as string) || 0,
        minimum_stock: parseFloat(formData.get('minimum_stock') as string) || 0,
        maximum_stock: parseFloat(formData.get('maximum_stock') as string) || 100,
        unit_price: parseFloat(formData.get('unit_price') as string) || 0,
        average_daily_demand: parseFloat(formData.get('average_daily_demand') as string) || 0,
        lead_time_days: parseInt(formData.get('lead_time_days') as string) || 7,
        safety_stock: parseFloat(formData.get('safety_stock') as string) || 0,
      });
      fetchProduct();
      setShowEditModal(false);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update product');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="card p-8 text-center">
        <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Product not found</h2>
        <p className="text-gray-500 mb-4">{error || 'The product you&apos;re looking for doesn&apos;t exist.'}</p>
        <Link to="/products" className="btn-primary">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Products
        </Link>
      </div>
    );
  }

  // Calculate risk metrics
  const avgDemand = product.average_daily_demand || 1;
  const leadTime = product.lead_time_days;
  const safetyStock = product.safety_stock || 0;
  const reorderPoint = (avgDemand * leadTime) + safetyStock;
  const daysUntilStockout = avgDemand > 0 ? product.current_stock / avgDemand : Infinity;
  const stockoutRisk = daysUntilStockout <= 0 ? 'CRITICAL' :
    daysUntilStockout <= leadTime ? 'CRITICAL' :
    daysUntilStockout <= leadTime + 3 ? 'HIGH' :
    daysUntilStockout <= leadTime + 7 ? 'MEDIUM' : 'LOW';

  const riskColors: Record<string, { bg: string; text: string; border: string }> = {
    CRITICAL: { bg: 'bg-red-50', text: 'text-red-800', border: 'border-red-500' },
    HIGH: { bg: 'bg-orange-50', text: 'text-orange-800', border: 'border-orange-500' },
    MEDIUM: { bg: 'bg-yellow-50', text: 'text-yellow-800', border: 'border-yellow-500' },
    LOW: { bg: 'bg-green-50', text: 'text-green-800', border: 'border-green-500' },
  };

  const riskStyle = riskColors[stockoutRisk] || riskColors.LOW;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link to="/products" className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{product.name}</h1>
            <p className="text-gray-500">SKU: <span className="font-mono">{product.sku}</span></p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => fetchProduct()} className="btn-secondary">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
          <button onClick={() => setShowEditModal(true)} className="btn-secondary">
            <Edit className="w-4 h-4 mr-2" />
            Edit
          </button>
          <button onClick={handleDelete} className="btn-danger">
            <Trash2 className="w-4 h-4 mr-2" />
            Delete
          </button>
        </div>
      </div>

      {/* Risk Alert Banner */}
      {stockoutRisk !== 'LOW' && (
        <div className={`flex items-center gap-4 p-4 rounded-xl border ${riskStyle.bg} ${riskStyle.border}`}>
          <div className={`p-3 rounded-xl ${riskStyle.bg.replace('bg-', 'bg-').replace('50', '100')}`}>
            <AlertTriangle className={`w-6 h-6 ${riskStyle.text}`} />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900">{stockoutRisk} Risk Detected</h3>
            <p className="text-sm text-gray-600 mt-1">
              {stockoutRisk === 'CRITICAL'
                ? `Expected stockout in ${daysUntilStockout.toFixed(1)} days - before replenishment can arrive (${leadTime} day lead time)`
                : stockoutRisk === 'HIGH'
                ? `Inventory critically low - ${daysUntilStockout.toFixed(1)} days until stockout`
                : `Inventory requires monitoring - ${daysUntilStockout.toFixed(1)} days of coverage remaining`
              }
            </p>
          </div>
          <Link to="/reorder-recommendations" className="btn-primary">
            Create Reorder
          </Link>
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="kpi-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Current Stock</p>
              <p className="text-3xl font-bold text-gray-900">{product.current_stock.toLocaleString()}</p>
            </div>
            <div className="p-3 rounded-xl bg-blue-100">
              <Package className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Reorder Point</p>
              <p className="text-3xl font-bold text-gray-900">{reorderPoint.toFixed(1)}</p>
            </div>
            <div className="p-3 rounded-xl bg-orange-100">
              <AlertTriangle className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Days Until Stockout</p>
              <p className="text-3xl font-bold text-gray-900">
                {daysUntilStockout === Infinity ? '∞' : daysUntilStockout.toFixed(1)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-purple-100">
              <Clock className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Inventory Value</p>
              <p className="text-3xl font-bold text-gray-900">
                ${(product.current_stock * product.unit_price).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-green-100">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="card">
        <div className="border-b border-dashboard-border">
          <nav className="flex gap-4 p-4" aria-label="Product details tabs">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'overview'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('movements')}
              className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'movements'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Stock Movements
            </button>
            <button
              onClick={() => setActiveTab('demand')}
              className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'demand'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Demand History
            </button>
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Product Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Basic Information</h3>
                  <dl className="space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-gray-500">Category</dt>
                      <dd className="col-span-2 font-medium">{product.category || 'Uncategorized'}</dd>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-gray-500">SKU</dt>
                      <dd className="col-span-2 font-mono font-medium">{product.sku}</dd>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-gray-500">Unit Price</dt>
                      <dd className="col-span-2 font-medium">${product.unit_price.toFixed(2)}</dd>
                    </div>
                  </dl>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Inventory Settings</h3>
                  <dl className="space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-gray-500">Minimum Stock</dt>
                      <dd className="col-span-2 font-medium">{product.minimum_stock.toLocaleString()}</dd>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-gray-500">Maximum Stock</dt>
                      <dd className="col-span-2 font-medium">{product.maximum_stock.toLocaleString()}</dd>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-gray-500">Safety Stock</dt>
                      <dd className="col-span-2 font-medium">{product.safety_stock.toLocaleString()}</dd>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-gray-500">Avg Daily Demand</dt>
                      <dd className="col-span-2 font-medium">{avgDemand.toFixed(1)} units/day</dd>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-gray-500">Lead Time</dt>
                      <dd className="col-span-2 font-medium">{leadTime} days</dd>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-gray-500">Last Restocked</dt>
                      <dd className="col-span-2 font-medium">
                        {product.last_restock_date
                          ? new Date(product.last_restock_date).toLocaleDateString()
                          : 'Never'}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Risk Assessment */}
              <div className="border-t border-dashboard-border pt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk Assessment</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className={`p-4 rounded-lg ${riskStyle.bg} ${riskStyle.border}`}>
                    <p className="text-sm text-gray-500">Risk Level</p>
                    <p className={`text-2xl font-bold ${riskStyle.text}`}>{stockoutRisk}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-gray-50 border border-dashboard-border">
                    <p className="text-sm text-gray-500">Reorder Point</p>
                    <p className="text-2xl font-bold text-gray-900">{reorderPoint.toFixed(1)} units</p>
                    <p className="text-sm text-gray-500 mt-1">({avgDemand.toFixed(1)} × {leadTime}) + {safetyStock}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-gray-50 border border-dashboard-border">
                    <p className="text-sm text-gray-500">Coverage</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {daysUntilStockout === Infinity ? '∞' : daysUntilStockout.toFixed(1)} days
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      {product.current_stock.toLocaleString()} ÷ {avgDemand.toFixed(1)}/day
                    </p>
                  </div>
                </div>
              </div>

              {/* Supplier Info */}
              {product.supplier_id && (
                <div className="border-t border-dashboard-border pt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Supplier Information</h3>
                  <p className="text-gray-500">Supplier ID: {product.supplier_id}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'movements' && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Stock Movements</h3>
                <button className="btn-secondary">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Movement
                </button>
              </div>
              {movements.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Package className="w-12 h-12 mx-auto text-gray-300 mb-4" />
                  <p>No stock movements recorded yet</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="table-header">
                        <th className="table-cell">Date</th>
                        <th className="table-cell">Type</th>
                        <th className="table-cell">Quantity</th>
                        <th className="table-cell">Reference</th>
                      </tr>
                    </thead>
                    <tbody>
                      {movements.map((movement) => (
                        <tr key={movement.id} className="table-row">
                          <td className="table-cell">
                            {new Date(movement.movement_date).toLocaleString()}
                          </td>
                          <td className="table-cell">
                            <span className={`badge ${
                              movement.movement_type === 'IN' ? 'badge-low' :
                              movement.movement_type === 'OUT' ? 'badge-high' :
                              'badge-medium'
                            }`}>
                              {movement.movement_type}
                            </span>
                          </td>
                          <td className="table-cell font-medium">
                            {movement.movement_type === 'IN' ? '+' : movement.movement_type === 'OUT' ? '-' : ''}
                            {movement.quantity.toLocaleString()}
                          </td>
                          <td className="table-cell text-gray-500">
                            {movement.reference_type && movement.reference_id
                              ? `${movement.reference_type} #${movement.reference_id}`
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'demand' && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Demand History (Last 90 Days)</h3>
              {demandHistory.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <TrendingUp className="w-12 h-12 mx-auto text-gray-300 mb-4" />
                  <p>No demand history available</p>
                </div>
              ) : (
                <>
                  <div className="h-80 mb-6">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={demandHistory}>
                        <defs>
                          <linearGradient id="demandGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f47230" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#f47230" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          tick={{ fontSize: 11, fill: '#666666' }}
                          axisLine={{ stroke: '#c2c2c2' }}
                          tickLine={false}
                          interval="preserveStartEnd"
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#666666' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#fff',
                            border: '1px solid #e2e8f0',
                            borderRadius: '8px',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                          }}
                          formatter={(value: number) => [value, 'Units Demanded']}
                          labelFormatter={(value) => new Date(value).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                        />
                        <Area
                          type="monotone"
                          dataKey="demand_quantity"
                          stroke="#f47230"
                          strokeWidth={2}
                          fillOpacity={1}
                          fill="url(#demandGradient)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="table-header">
                          <th className="table-cell">Date</th>
                          <th className="table-cell">Demand Quantity</th>
                        </tr>
                      </thead>
                      <tbody>
                        {demandHistory.slice(-20).reverse().map((entry) => (
                          <tr key={entry.id} className="table-row">
                            <td className="table-cell">
                              {new Date(entry.date).toLocaleDateString()}
                            </td>
                            <td className="table-cell font-medium">{entry.demand_quantity}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && product && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/50" onClick={() => setShowEditModal(false)} />
            <div className="relative bg-dashboard-card rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-4 border-b border-dashboard-border">
                <h2 className="text-xl font-semibold text-gray-900">Edit Product</h2>
                <button onClick={() => setShowEditModal(false)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <form onSubmit={handleUpdate} className="p-6 space-y-4">
                <div>
                  <label htmlFor="name" className="label">Product Name</label>
                  <input id="name" name="name" type="text" defaultValue={product.name} required className="input" />
                </div>
                <div>
                  <label htmlFor="category" className="label">Category</label>
                  <input id="category" name="category" type="text" defaultValue={product.category || ''} className="input" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="current_stock" className="label">Current Stock</label>
                    <input id="current_stock" name="current_stock" type="number" min="0" step="1" defaultValue={product.current_stock} className="input" />
                  </div>
                  <div>
                    <label htmlFor="minimum_stock" className="label">Minimum Stock</label>
                    <input id="minimum_stock" name="minimum_stock" type="number" min="0" step="1" defaultValue={product.minimum_stock} className="input" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="maximum_stock" className="label">Maximum Stock</label>
                    <input id="maximum_stock" name="maximum_stock" type="number" min="1" step="1" defaultValue={product.maximum_stock} className="input" />
                  </div>
                  <div>
                    <label htmlFor="safety_stock" className="label">Safety Stock</label>
                    <input id="safety_stock" name="safety_stock" type="number" min="0" step="0.1" defaultValue={product.safety_stock} className="input" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="unit_price" className="label">Unit Price</label>
                    <input id="unit_price" name="unit_price" type="number" min="0" step="0.01" defaultValue={product.unit_price} className="input" />
                  </div>
                  <div>
                    <label htmlFor="average_daily_demand" className="label">Avg Daily Demand</label>
                    <input id="average_daily_demand" name="average_daily_demand" type="number" min="0" step="0.1" defaultValue={product.average_daily_demand} className="input" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="lead_time_days" className="label">Lead Time (days)</label>
                    <input id="lead_time_days" name="lead_time_days" type="number" min="1" step="1" defaultValue={product.lead_time_days} className="input" />
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-dashboard-border">
                  <button type="button" onClick={() => setShowEditModal(false)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}