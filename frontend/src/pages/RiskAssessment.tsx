import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { RiskAssessmentResult } from '../types/api';
import {
  AlertTriangle,
  TrendingUp,
  Shield,
  Clock,
  Package,
  RefreshCw,
  Download,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const RISK_COLORS = {
  CRITICAL: { bg: 'bg-red-50', text: 'text-red-800', border: 'border-red-500', iconBg: 'bg-red-100', iconColor: 'text-red-600' },
  HIGH: { bg: 'bg-orange-50', text: 'text-orange-800', border: 'border-orange-500', iconBg: 'bg-orange-100', iconColor: 'text-orange-600' },
  MEDIUM: { bg: 'bg-yellow-50', text: 'text-yellow-800', border: 'border-yellow-500', iconBg: 'bg-yellow-100', iconColor: 'text-yellow-600' },
  LOW: { bg: 'bg-green-50', text: 'text-green-800', border: 'border-green-500', iconBg: 'bg-green-100', iconColor: 'text-green-600' },
};

const RISK_ORDER = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

export default function RiskAssessment() {
  const [assessments, setAssessments] = useState<RiskAssessmentResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('');

  useEffect(() => {
    fetchAssessments();
  }, []);

  const fetchAssessments = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/risk-assessments');
      setAssessments(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load risk assessments');
    } finally {
      setIsLoading(false);
    }
  };

  const getRiskCounts = () => {
    const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
    assessments.forEach(a => counts[a.risk_category as keyof typeof counts]++);
    return counts;
  };

  const filteredAssessments = assessments.filter(a =>
    !filter || a.risk_category === filter
  ).sort((a, b) => RISK_ORDER.indexOf(a.risk_category) - RISK_ORDER.indexOf(b.risk_category));

  const riskCounts = getRiskCounts();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Risk Assessment</h1>
          <p className="text-gray-500 mt-1">Identify products at risk of stockout</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-secondary" onClick={fetchAssessments}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
          <button className="btn-primary">
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </button>
        </div>
      </div>

      {/* Risk Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {RISK_ORDER.map((risk) => {
          const colors = RISK_COLORS[risk as keyof typeof RISK_COLORS];
          return (
            <Link
              key={risk}
              to={`/risk-assessment?filter=${risk}`}
              className={`card p-5 hover:shadow-md transition-colors ${colors.border}`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium capitalize">{risk.toLowerCase()} risk</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{riskCounts[risk as keyof typeof riskCounts]}</p>
                </div>
                <div className={`p-3 rounded-xl ${colors.iconBg}`}>
                  <AlertTriangle className={`w-6 h-6 ${colors.iconColor}`} />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Filter Tabs */}
      <div className="card">
        <div className="border-b border-dashboard-border">
          <nav className="flex gap-1 p-1" aria-label="Risk filter tabs">
            <button
              onClick={() => setFilter('')}
              className={`py-2 px-4 rounded-lg font-medium text-sm transition-colors ${
                !filter
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              All ({assessments.length})
            </button>
            {RISK_ORDER.map((risk) => {
              const colors = RISK_COLORS[risk as keyof typeof RISK_COLORS];
              return (
                <button
                  key={risk}
                  onClick={() => setFilter(risk)}
                  className={`py-2 px-4 rounded-lg font-medium text-sm transition-colors ${
                    filter === risk
                      ? `${colors.bg} ${colors.text}`
                      : 'text-gray-500 hover:bg-gray-100'
                  }`}
                >
                  {risk} ({riskCounts[risk as keyof typeof riskCounts]})
                </button>
              );
            })}
          </nav>
        </div>

        {/* Assessments Table */}
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary-500 border-t-transparent mx-auto" />
              <p className="mt-2 text-gray-500">Loading risk assessments...</p>
            </div>
          ) : error ? (
            <div className="p-8 text-center text-red-500">
              <p>{error}</p>
              <button onClick={fetchAssessments} className="btn-primary mt-4">Retry</button>
            </div>
          ) : filteredAssessments.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <AlertTriangle className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <p>No products match the selected filter</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="table-header">
                  <th className="table-cell">Product</th>
                  <th className="table-cell">Current Stock</th>
                  <th className="table-cell">Forecasted Daily Demand</th>
                  <th className="table-cell">Lead Time</th>
                  <th className="table-cell">Reorder Point</th>
                  <th className="table-cell">Days Until Stockout</th>
                  <th className="table-cell">Risk Level</th>
                  <th className="table-cell">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssessments.map((assessment) => {
                  const colors = RISK_COLORS[assessment.risk_category as keyof typeof RISK_COLORS];
                  return (
                    <tr key={assessment.product_id} className="table-row">
                      <td className="table-cell">
                        <Link to={`/products/${assessment.product_id}`} className="font-medium text-gray-900 hover:text-primary-600">
                          {assessment.product_name}
                        </Link>
                      </td>
                      <td className="table-cell font-medium">
                        {assessment.current_inventory.toLocaleString()}
                      </td>
                      <td className="table-cell">
                        {assessment.forecasted_daily_demand.toFixed(1)}/day
                      </td>
                      <td className="table-cell">
                        {assessment.supplier_lead_time} days
                      </td>
                      <td className="table-cell font-medium">
                        {assessment.reorder_point.toFixed(1)}
                      </td>
                      <td className="table-cell">
                        {assessment.days_until_stockout === null || assessment.days_until_stockout === Infinity
                          ? '∞'
                          : assessment.days_until_stockout.toFixed(1)}
                      </td>
                      <td className="table-cell">
                        <span className={`badge ${colors.bg.replace('bg-', '').replace('50', '100')} ${colors.text}`}>
                          {assessment.risk_category}
                        </span>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/products/${assessment.product_id}`}
                            className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
                            title="View product"
                          >
                            <ExternalLink className="w-5 h-5" />
                          </Link>
                          <Link
                            to="/reorder-recommendations"
                            className="p-2 rounded-lg hover:bg-gray-100 text-primary-600 hover:bg-primary-50 transition-colors"
                            title="Create reorder"
                          >
                            <Package className="w-5 h-5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Detail View for Selected Assessment */}
        {filteredAssessments.length > 0 && (
          <div className="border-t border-dashboard-border">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {filteredAssessments.slice(0, 4).map((assessment, index) => {
                  const colors = RISK_COLORS[assessment.risk_category as keyof typeof RISK_COLORS];
                  return (
                    <div
                      key={assessment.product_id}
                      className={`p-4 rounded-lg border ${colors.bg} ${colors.border}`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium text-gray-900">{assessment.product_name}</h4>
                        <span className={`badge ${colors.bg.replace('bg-', '').replace('50', '100')} ${colors.text}`}>
                          {assessment.risk_category}
                        </span>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Current Stock</span>
                          <span className="font-medium">{assessment.current_inventory.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Forecasted Demand</span>
                          <span className="font-medium">{assessment.forecasted_daily_demand.toFixed(1)}/day</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Reorder Point</span>
                          <span className="font-medium">{assessment.reorder_point.toFixed(1)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Days Until Stockout</span>
                          <span className="font-medium">
                            {assessment.days_until_stockout === null || assessment.days_until_stockout === Infinity
                              ? '∞'
                              : assessment.days_until_stockout.toFixed(1)}
                          </span>
                        </div>
                      </div>
                      <p className="mt-3 text-xs text-gray-600">{assessment.explanation}</p>
                    </div>
                  );
                })}
              </div>
              {filteredAssessments.length > 4 && (
                <p className="mt-4 text-sm text-gray-500 text-center">
                  And {filteredAssessments.length - 4} more products at risk...
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Explanation */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk Assessment Methodology</h3>
        <div className="space-y-3 text-sm text-gray-600">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">CRITICAL</p>
              <p>Expected stockout before replenishment can arrive (days until stockout ≤ lead time). Immediate action required.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">HIGH</p>
              <p>Inventory dangerously close to depletion (days until stockout ≤ lead time + 3 days). Expedited reorder recommended.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-yellow-100 flex items-center justify-center flex-shrink-0">
              <Shield className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">MEDIUM</p>
              <p>Inventory requires monitoring (days until stockout ≤ lead time + 7 days). Plan reorder soon.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0">
              <Clock className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">LOW</p>
              <p>Inventory is currently healthy (days until stockout &gt; lead time + 7 days). No immediate action needed.</p>
            </div>
          </div>
        </div>
        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
          <p className="text-sm text-gray-600">
            <strong>Formulas:</strong>
            <br />
            Reorder Point = (Average Daily Demand × Lead Time) + Safety Stock
            <br />
            Days Until Stockout = Current Stock / Forecasted Average Daily Demand
          </p>
        </div>
      </div>
    </div>
  );
}