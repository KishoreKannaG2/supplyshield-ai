import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { AlertResponse } from '../types/api';
import {
  Bell,
  CheckCircle,
  X,
  Filter,
  RefreshCw,
  Download,
  AlertTriangle,
  Info,
  Clock,
  Package,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const SEVERITY_COLORS = {
  CRITICAL: { bg: 'bg-red-50', text: 'text-red-800', border: 'border-red-500', iconBg: 'bg-red-100', iconColor: 'text-red-600' },
  HIGH: { bg: 'bg-orange-50', text: 'text-orange-800', border: 'border-orange-500', iconBg: 'bg-orange-100', iconColor: 'text-orange-600' },
  MEDIUM: { bg: 'bg-yellow-50', text: 'text-yellow-800', border: 'border-yellow-500', iconBg: 'bg-yellow-100', iconColor: 'text-yellow-600' },
  LOW: { bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-500', iconBg: 'bg-blue-100', iconColor: 'text-blue-600' },
};

const SEVERITY_ORDER = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

export default function Alerts() {
  const [alerts, setAlerts] = useState<AlertResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState('');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);

  useEffect(() => {
    fetchAlerts();
  }, [severityFilter, showUnreadOnly]);

  const fetchAlerts = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (severityFilter) params.append('severity', severityFilter);
      if (showUnreadOnly) params.append('unread_only', 'true');

      const response = await api.get(`/alerts?${params.toString()}`);
      setAlerts(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load alerts');
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkRead = async (alertId: number) => {
    try {
      await api.put(`/alerts/${alertId}/read`);
      setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, is_read: true } : a));
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to mark as read');
    }
  };

  const handleResolve = async (alertId: number) => {
    try {
      await api.put(`/alerts/${alertId}/resolve`);
      setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, is_read: true, resolved_at: new Date().toISOString() } : a));
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to resolve alert');
    }
  };

  const handleMarkAllRead = async () => {
    const unreadAlerts = alerts.filter(a => !a.is_read);
    for (const alert of unreadAlerts) {
      await handleMarkRead(alert.id);
    }
  };

  const getSeverityColors = (severity: string) => {
    return SEVERITY_COLORS[severity as keyof typeof SEVERITY_COLORS] || SEVERITY_COLORS.LOW;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const unreadCount = alerts.filter(a => !a.is_read).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Alerts & Notifications</h1>
          <p className="text-gray-500 mt-1">Monitor and manage supply chain alerts</p>
        </div>
        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <button onClick={handleMarkAllRead} className="btn-secondary">
              <CheckCircle className="w-4 h-4 mr-2" />
              Mark All Read ({unreadCount})
            </button>
          )}
          <button className="btn-secondary" onClick={fetchAlerts}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
          <button className="btn-primary">
            <Download className="w-4 h-4 mr-2" />
            Export
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-gray-700">Severity:</label>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="input w-auto"
            >
              <option value="">All Severities</option>
              {SEVERITY_ORDER.map(severity => (
                <option key={severity} value={severity}>{severity}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showUnreadOnly}
                onChange={(e) => setShowUnreadOnly(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm font-medium text-gray-700">Unread only</span>
            </label>
          </div>

          <div className="flex-1"></div>

          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span>Total: <span className="font-medium text-gray-900">{alerts.length}</span></span>
            <span>Unread: <span className="font-medium text-red-600">{unreadCount}</span></span>
          </div>
        </div>
      </div>

      {/* Alerts List */}
      <div className="table-container">
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary-500 border-t-transparent mx-auto" />
            <p className="mt-2 text-gray-500">Loading alerts...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-500">
            <p>{error}</p>
            <button onClick={fetchAlerts} className="btn-primary mt-4">Retry</button>
          </div>
        ) : alerts.length === 0 ? (
          <div className="p-12 text-center">
            <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-1">No alerts</h3>
            <p className="text-gray-500">All clear! No alerts match your current filters.</p>
          </div>
        ) : (
          <div className="divide-y divide-dashboard-border">
            {alerts.map((alert) => {
              const colors = getSeverityColors(alert.severity);
              const timeAgo = getTimeAgo(alert.created_at);

              return (
                <div
                  key={alert.id}
                  className={`p-4 hover:bg-gray-50 transition-colors ${!alert.is_read ? 'bg-blue-50/50' : ''}`}
                >
                  <div className="flex gap-4">
                    <div className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${colors.iconBg}`}>
                      {alert.severity === 'CRITICAL' || alert.severity === 'HIGH' ? (
                        <AlertTriangle className={`w-5 h-5 ${colors.iconColor}`} />
                      ) : alert.severity === 'MEDIUM' ? (
                        <Info className={`w-5 h-5 ${colors.iconColor}`} />
                      ) : (
                        <Bell className={`w-5 h-5 ${colors.iconColor}`} />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 flex-wrap">
                            <h3 className="font-semibold text-gray-900">{alert.title}</h3>
                            <span className={`badge ${colors.bg.replace('bg-', '').replace('50', '100')} ${colors.text}`}>
                              {alert.severity}
                            </span>
                            {!alert.is_read && (
                              <span className="badge bg-blue-100 text-blue-800">New</span>
                            )}
                            {alert.resolved_at && (
                              <span className="badge bg-green-100 text-green-800">Resolved</span>
                            )}
                          </div>
                          <p className="text-gray-600 mt-1">{alert.description}</p>
                          {alert.product_name && (
                            <div className="flex items-center gap-2 mt-2">
                              <Package className="w-4 h-4 text-gray-400" />
                              <Link
                                to={`/products/${alert.product_id}`}
                                className="text-sm text-primary-600 hover:text-primary-500 font-medium"
                              >
                                {alert.product_name}
                              </Link>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col items-end gap-2 sm:flex-row">
                          <div className="flex items-center gap-1 text-sm text-gray-500">
                            <Clock className="w-4 h-4" />
                            <span>{timeAgo}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {!alert.is_read && (
                              <button
                                onClick={() => handleMarkRead(alert.id)}
                                className="btn-secondary text-sm px-3 py-1.5"
                              >
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Mark Read
                              </button>
                            )}
                            {!alert.resolved_at && (
                              <button
                                onClick={() => handleResolve(alert.id)}
                                className="btn-primary text-sm px-3 py-1.5"
                              >
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Resolve
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center gap-4 text-xs text-gray-400">
                        <span>Created: {formatDate(alert.created_at)}</span>
                        {alert.resolved_at && (
                          <span>Resolved: {formatDate(alert.resolved_at)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Alert Summary */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Alert Summary by Severity</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SEVERITY_ORDER.map((severity) => {
            const colors = getSeverityColors(severity);
            const count = alerts.filter(a => a.severity === severity).length;
            const unreadCount = alerts.filter(a => a.severity === severity && !a.is_read).length;
            return (
              <div key={severity} className={`p-4 rounded-lg border ${colors.bg} ${colors.border}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`font-medium ${colors.text}`}>{severity}</span>
                  <span className="text-2xl font-bold text-gray-900">{count}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <span>{unreadCount} unread</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function getTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(dateStr);
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}