import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
  DashboardKPIs,
  InventoryTrendPoint,
  RiskDistributionPoint,
  SupplierPerformancePoint,
  DemandTrendPoint,
  CriticalAlert,
} from '../types/api';
import {
  Package,
  DollarSign,
  AlertTriangle,
  TrendingUp,
  ShoppingCart,
  Truck,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

const RISK_COLORS = {
  CRITICAL: '#dc2626',
  HIGH: '#ea580c',
  MEDIUM: '#f59e0b',
  LOW: '#16a34a',
};

const CHART_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac'];

export default function Dashboard() {
  const { user } = useAuth();
  const [kpis, setKpis] = useState<DashboardKPIs | null>(null);
  const [inventoryTrend, setInventoryTrend] = useState<InventoryTrendPoint[]>([]);
  const [riskDistribution, setRiskDistribution] = useState<RiskDistributionPoint[]>([]);
  const [supplierPerformance, setSupplierPerformance] = useState<SupplierPerformancePoint[]>([]);
  const [demandTrend, setDemandTrend] = useState<DemandTrendPoint[]>([]);
  const [criticalAlerts, setCriticalAlerts] = useState<CriticalAlert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      const [
        kpisRes,
        inventoryTrendRes,
        riskDistributionRes,
        supplierPerformanceRes,
        demandTrendRes,
        criticalAlertsRes,
      ] = await Promise.all([
        api.get('/dashboard/kpis'),
        api.get('/dashboard/inventory-trend?days=30'),
        api.get('/dashboard/risk-distribution'),
        api.get('/dashboard/supplier-performance'),
        api.get('/dashboard/demand-trend?days=30'),
        api.get('/dashboard/critical-alerts?limit=5'),
      ]);

      setKpis(kpisRes.data);
      setInventoryTrend(inventoryTrendRes.data);
      setRiskDistribution(riskDistributionRes.data);
      setSupplierPerformance(supplierPerformanceRes.data);
      setDemandTrend(demandTrendRes.data);
      setCriticalAlerts(criticalAlertsRes.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card p-8 text-center">
        <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Failed to load dashboard</h2>
        <p className="text-gray-500 mb-4">{error}</p>
        <button onClick={fetchDashboardData} className="btn-primary">
          Try again
        </button>
      </div>
    );
  }

  const kpiCards = [
    {
      title: 'Total Products',
      value: kpis?.total_products || 0,
      icon: Package,
      color: 'bg-blue-500',
      iconColor: 'text-blue-500',
      trend: '+2.1%',
      trendUp: true,
    },
    {
      title: 'Total Inventory Value',
      value: `$${(kpis?.total_inventory_value || 0).toLocaleString(undefined, { minimumFractionDigits: 0 })}`,
      icon: DollarSign,
      color: 'bg-green-500',
      iconColor: 'text-green-500',
      trend: '+5.3%',
      trendUp: true,
    },
    {
      title: 'Products at Risk',
      value: kpis?.products_at_risk || 0,
      icon: AlertTriangle,
      color: 'bg-red-500',
      iconColor: 'text-red-500',
      trend: 'Requires attention',
      trendUp: false,
    },
    {
      title: 'Below Reorder Level',
      value: kpis?.products_below_reorder || 0,
      icon: TrendingUp,
      color: 'bg-orange-500',
      iconColor: 'text-orange-500',
      trend: 'Monitor closely',
      trendUp: false,
    },
    {
      title: 'Pending Orders',
      value: kpis?.pending_orders || 0,
      icon: ShoppingCart,
      color: 'bg-purple-500',
      iconColor: 'text-purple-500',
      trend: 'In progress',
      trendUp: true,
    },
    {
      title: 'Avg Supplier Reliability',
      value: `${((kpis?.average_supplier_reliability || 1) * 100).toFixed(1)}%`,
      icon: Truck,
      color: 'bg-cyan-500',
      iconColor: 'text-cyan-500',
      trend: 'Stable',
      trendUp: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-1">
            Welcome back, {user?.email?.split('@')[0] || 'User'}. Here&apos;s your supply chain overview.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-secondary">Export Report</button>
          <button className="btn-primary">
            <ExternalLink className="w-4 h-4 mr-2" />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((kpi, index) => (
          <Link key={index} to="/" className="kpi-card hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">{kpi.title}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{kpi.value}</p>
                <div className="flex items-center gap-1 mt-2">
                  <span className={`text-sm font-medium ${kpi.trendUp ? 'text-green-600' : 'text-red-600'}`}>
                    {kpi.trend}
                  </span>
                </div>
              </div>
              <div className={`p-3 rounded-xl ${kpi.color}`}>
                <kpi.icon className={`w-6 h-6 ${kpi.iconColor}`} />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Inventory Trend */}
        <div className="chart-container">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Inventory Levels (30 Days)</h3>
            <Link to="/products" className="text-sm text-primary-600 hover:text-primary-500 flex items-center gap-1">
              View all <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={inventoryTrend}>
                <defs>
                  <linearGradient id="inventoryGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#257de0" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#257de0" stopOpacity={0} />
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
                  tickFormatter={(value) => value >= 1000 ? `${(value/1000).toFixed(1)}k` : value}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  }}
                  formatter={(value: number) => [value.toLocaleString(), 'Total Stock']}
                  labelFormatter={(value) => new Date(value).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="total_stock"
                  stroke="#257de0"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#inventoryGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Demand Trend */}
        <div className="chart-container">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Total Demand (30 Days)</h3>
            <Link to="/forecasting" className="text-sm text-primary-600 hover:text-primary-500 flex items-center gap-1">
              View forecast <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={demandTrend}>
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
                  tickFormatter={(value) => value >= 1000 ? `${(value/1000).toFixed(1)}k` : value}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  }}
                  formatter={(value: number) => [value.toLocaleString(), 'Total Demand']}
                  labelFormatter={(value) => new Date(value).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                />
                <Line
                  type="monotone"
                  dataKey="total_demand"
                  stroke="#f47230"
                  strokeWidth={2}
                  dot={{ r: 4, strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Risk Distribution */}
        <div className="chart-container">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Risk Distribution</h3>
            <Link to="/risk-assessment" className="text-sm text-primary-600 hover:text-primary-500 flex items-center gap-1">
              View details <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="h-72 flex flex-col">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={riskDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="count"
                  nameKey="category"
                  label={({ category, count, percent }) => `${category}: ${count} (${(percent * 100).toFixed(0)}%)`}
                  labelLine={false}
                >
                  {riskDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={RISK_COLORS[entry.category as keyof typeof RISK_COLORS] || CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  }}
                  formatter={(value: number) => [value, 'Products']}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap justify-center gap-4 mt-4 pt-4 border-t border-dashboard-border">
              {Object.entries(RISK_COLORS).map(([category, color]) => (
                <div key={category} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                  <span className="text-sm text-gray-600 capitalize">{category.toLowerCase()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Supplier Performance */}
        <div className="chart-container">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Supplier Performance</h3>
            <Link to="/suppliers" className="text-sm text-primary-600 hover:text-primary-500 flex items-center gap-1">
              View all <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={supplierPerformance} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#666666' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => `${(value * 100).toFixed(0)}%`}
                />
                <YAxis
                  type="category"
                  dataKey="supplier_name"
                  width={140}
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
                  formatter={(value: number, name: string) => {
                    if (name === 'reliability') return [`${(value * 100).toFixed(1)}%`, 'Reliability'];
                    if (name === 'avg_delivery_time') return [`${value.toFixed(1)} days`, 'Avg Delivery'];
                    return [value, name];
                  }}
                />
                <Legend />
                <Bar
                  dataKey="reliability"
                  name="Reliability"
                  fill="#257de0"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={30}
                />
                <Bar
                  dataKey="avg_delivery_time"
                  name="Avg Delivery Time"
                  fill="#f47230"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={30}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Critical Alerts */}
      {criticalAlerts.length > 0 && (
        <div className="chart-container">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Critical Alerts</h3>
            <Link to="/alerts" className="text-sm text-primary-600 hover:text-primary-500 flex items-center gap-1">
              View all <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {criticalAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`flex items-start gap-4 p-4 rounded-lg border-l-4 ${
                  alert.severity === 'CRITICAL'
                    ? 'bg-red-50 border-red-500'
                    : 'bg-orange-50 border-orange-500'
                }`}
              >
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  alert.severity === 'CRITICAL' ? 'bg-red-100' : 'bg-orange-100'
                }`}>
                  <AlertTriangle
                    className={`w-5 h-5 ${
                      alert.severity === 'CRITICAL' ? 'text-red-600' : 'text-orange-600'
                    }`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium text-gray-900">{alert.title}</h4>
                    <span className={`badge ${alert.severity === 'CRITICAL' ? 'badge-critical' : 'badge-high'}`}>
                      {alert.severity}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{alert.description}</p>
                  {alert.product_name && (
                    <p className="text-sm text-gray-500 mt-1">
                      Product: <span className="font-medium">{alert.product_name}</span>
                    </p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">
                    {new Date(alert.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="chart-container">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/products" className="card p-5 hover:shadow-md transition-shadow group">
            <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center group-hover:bg-blue-200 transition-colors">
              <Package className="w-6 h-6 text-blue-600" />
            </div>
            <h4 className="mt-3 font-semibold text-gray-900">Manage Products</h4>
            <p className="text-sm text-gray-500 mt-1">Add, edit, or view inventory items</p>
          </Link>
          <Link to="/forecasting" className="card p-5 hover:shadow-md transition-shadow group">
            <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center group-hover:bg-orange-200 transition-colors">
              <TrendingUp className="w-6 h-6 text-orange-600" />
            </div>
            <h4 className="mt-3 font-semibold text-gray-900">Generate Forecast</h4>
            <p className="text-sm text-gray-500 mt-1">Predict future demand with AI models</p>
          </Link>
          <Link to="/risk-assessment" className="card p-5 hover:shadow-md transition-shadow group">
            <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center group-hover:bg-red-200 transition-colors">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <h4 className="mt-3 font-semibold text-gray-900">Check Risk Levels</h4>
            <p className="text-sm text-gray-500 mt-1">Identify products at risk of stockout</p>
          </Link>
          <Link to="/purchase-orders" className="card p-5 hover:shadow-md transition-shadow group">
            <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center group-hover:bg-green-200 transition-colors">
              <ShoppingCart className="w-6 h-6 text-green-600" />
            </div>
            <h4 className="mt-3 font-semibold text-gray-900">Create Purchase Order</h4>
            <p className="text-sm text-gray-500 mt-1">Order stock from suppliers</p>
          </Link>
        </div>
      </div>
    </div>
  );
}