import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { PurchaseOrderResponse, PurchaseOrderCreate } from '../types/api';
import {
  Plus,
  Search,
  RefreshCw,
  Edit,
  Trash2,
  Truck,
  Clock,
  CheckCircle,
  XCircle,
  Package,
  Download,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

const STATUS_COLORS = {
  Draft: { bg: 'bg-gray-100', text: 'text-gray-800' },
  Pending: { bg: 'bg-blue-100', text: 'text-blue-800' },
  Confirmed: { bg: 'bg-purple-100', text: 'text-purple-800' },
  Shipped: { bg: 'bg-orange-100', text: 'text-orange-800' },
  Delivered: { bg: 'bg-green-100', text: 'text-green-800' },
  Delayed: { bg: 'bg-red-100', text: 'text-red-800' },
  Cancelled: { bg: 'bg-gray-100', text: 'text-gray-500' },
};

const STATUS_ORDER = ['Draft', 'Pending', 'Confirmed', 'Shipped', 'Delivered', 'Delayed', 'Cancelled'];

export default function PurchaseOrders() {
  const [orders, setOrders] = useState<PurchaseOrderResponse[]>([]);
  const [products, setProducts] = useState<{id: number, name: string, sku: string, unit_price: number}[]>([]);
  const [suppliers, setSuppliers] = useState<{id: number, name: string}[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [expandedOrder, setExpandedOrder] = useState<number | null>(null);
  const [newOrderItems, setNewOrderItems] = useState<{product_id: number, quantity: number, unit_price: number}[]>([{product_id: 0, quantity: 1, unit_price: 0}]);

  useEffect(() => {
    fetchOrders();
    fetchProducts();
    fetchSuppliers();
  }, []);

  const fetchOrders = async () => {
    try {
      setIsLoading(true);
      const params = statusFilter ? `?status=${statusFilter}` : '';
      const response = await api.get(`/purchase-orders${params}`);
      setOrders(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load purchase orders');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products');
      setProducts(response.data.map(p => ({ id: p.id, name: p.name, sku: p.sku, unit_price: p.unit_price })));
    } catch (err) {
      console.error('Failed to load products');
    }
  };

  const fetchSuppliers = async () => {
    try {
      const response = await api.get('/suppliers');
      setSuppliers(response.data.map(s => ({ id: s.id, name: s.name })));
    } catch (err) {
      console.error('Failed to load suppliers');
    }
  };

  const handleCreateOrder = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const items = newOrderItems.filter(item => item.product_id > 0 && item.quantity > 0);
    if (items.length === 0) {
      alert('Please add at least one item');
      return;
    }

    try {
      await api.post('/purchase-orders', {
        supplier_id: parseInt(formData.get('supplier_id') as string),
        expected_delivery: formData.get('expected_delivery') as string,
        items: items,
      });
      fetchOrders();
      setShowCreateModal(false);
      setNewOrderItems([{product_id: 0, quantity: 1, unit_price: 0}]);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create purchase order');
    }
  };

  const handleAddItem = () => {
    setNewOrderItems([...newOrderItems, {product_id: 0, quantity: 1, unit_price: 0}]);
  };

  const handleRemoveItem = (index: number) => {
    setNewOrderItems(newOrderItems.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: string, value: string | number) => {
    setNewOrderItems(prev => prev.map((item, i) =>
      i === index ? { ...item, [field]: field === 'product_id' ? parseInt(value as string) : value } : item
    ));
  };

  const handleUpdateStatus = async (orderId: number, status: string) => {
    try {
      await api.put(`/purchase-orders/${orderId}`, { status });
      fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update order');
    }
  };

  const handleReceive = async (orderId: number) => {
    try {
      await api.post(`/purchase-orders/${orderId}/receive`);
      fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to receive order');
    }
  };

  const getStatusColor = (status: string) => {
    return STATUS_COLORS[status as keyof typeof STATUS_COLORS] || { bg: 'bg-gray-100', text: 'text-gray-800' };
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Purchase Orders</h1>
          <p className="text-gray-500 mt-1">Manage your procurement orders</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-secondary" onClick={fetchOrders}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
          <button className="btn-primary" onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Create Order
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input w-auto"
          >
            <option value="">All Statuses</option>
            {STATUS_ORDER.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search orders by number..."
              className="input pl-10"
            />
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="table-container">
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary-500 border-t-transparent mx-auto" />
            <p className="mt-2 text-gray-500">Loading orders...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-500">
            <p>{error}</p>
            <button onClick={fetchOrders} className="btn-primary mt-4">Retry</button>
          </div>
        ) : orders.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <Package className="w-12 h-12 mx-auto text-gray-300 mb-4" />
            <p>No purchase orders found. <button onClick={() => setShowCreateModal(true)} className="text-primary-600 hover:underline">Create your first order</button></p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="table-header">
                    <th className="table-cell w-12"></th>
                    <th className="table-cell">Order Number</th>
                    <th className="table-cell">Supplier</th>
                    <th className="table-cell">Status</th>
                    <th className="table-cell">Items</th>
                    <th className="table-cell">Total Amount</th>
                    <th className="table-cell">Expected Delivery</th>
                    <th className="table-cell">Created</th>
                    <th className="table-cell">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const statusColors = getStatusColor(order.status);
                    return (
                      <>
                        <tr
                          key={order.id}
                          className={`table-row ${expandedOrder === order.id ? 'bg-blue-50' : ''}`}
                        >
                          <td className="table-cell">
                            <button
                              onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                              className="p-1 rounded hover:bg-gray-100"
                            >
                              {expandedOrder === order.id ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                            </button>
                          </td>
                          <td className="table-cell font-mono font-medium">{order.order_number}</td>
                          <td className="table-cell">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-lg bg-primary-100 flex items-center justify-center">
                                <Truck className="w-4 h-4 text-primary-600" />
                              </div>
                              {order.supplier?.name || `Supplier #${order.supplier_id}`}
                            </div>
                          </td>
                          <td className="table-cell">
                            <span className={`badge ${statusColors.bg} ${statusColors.text}`}>
                              {order.status}
                            </span>
                          </td>
                          <td className="table-cell">{order.items.length} item(s)</td>
                          <td className="table-cell font-medium">${order.total_amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          <td className="table-cell">{formatDate(order.expected_delivery)}</td>
                          <td className="table-cell">{formatDate(order.created_at)}</td>
                          <td className="table-cell">
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                                className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
                                title="Expand"
                              >
                                <ExternalLink className="w-5 h-5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                        {expandedOrder === order.id && (
                          <tr className="bg-blue-50">
                            <td colSpan={9} className="p-4">
                              <div className="ml-12 space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                  <div className="p-3 bg-white rounded border border-dashboard-border">
                                    <p className="text-sm text-gray-500">Expected Delivery</p>
                                    <p className="font-medium">{formatDate(order.expected_delivery)}</p>
                                  </div>
                                  <div className="p-3 bg-white rounded border border-dashboard-border">
                                    <p className="text-sm text-gray-500">Actual Delivery</p>
                                    <p className="font-medium">{order.actual_delivery ? formatDate(order.actual_delivery) : 'Not delivered'}</p>
                                  </div>
                                  <div className="p-3 bg-white rounded border border-dashboard-border">
                                    <p className="text-sm text-gray-500">Total Amount</p>
                                    <p className="font-medium text-lg">${order.total_amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                                  </div>
                                </div>

                                {/* Order Items */}
                                <div className="border-t border-dashboard-border pt-4">
                                  <h4 className="font-medium text-gray-900 mb-2">Order Items</h4>
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                      <thead>
                                        <tr className="border-b border-dashboard-border">
                                          <th className="text-left pb-2 text-gray-500">Product</th>
                                          <th className="text-left pb-2 text-gray-500">Qty Ordered</th>
                                          <th className="text-left pb-2 text-gray-500">Qty Received</th>
                                          <th className="text-left pb-2 text-gray-500">Unit Price</th>
                                          <th className="text-left pb-2 text-gray-500">Total</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {order.items.map((item, index) => (
                                          <tr key={item.id} className="border-b border-dashboard-border/50">
                                            <td className="py-2">
                                              {item.product?.name || `Product #${item.product_id}`}
                                              <br />
                                              <span className="text-xs text-gray-400 font-mono">{item.product?.sku || ''}</span>
                                            </td>
                                            <td className="py-2 font-medium">{item.quantity_ordered}</td>
                                            <td className="py-2">{item.quantity_received}</td>
                                            <td className="py-2">${item.unit_price.toFixed(2)}</td>
                                            <td className="py-2 font-medium">${item.total_price.toFixed(2)}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>

                                {/* Status Actions */}
                                {order.status !== 'Delivered' && order.status !== 'Cancelled' && (
                                  <div className="border-t border-dashboard-border pt-4">
                                    <h4 className="font-medium text-gray-900 mb-3">Update Status</h4>
                                    <div className="flex flex-wrap gap-2">
                                      {STATUS_ORDER
                                        .filter(s => s !== order.status && s !== 'Cancelled')
                                        .map((status) => (
                                          <button
                                            key={status}
                                            onClick={() => handleUpdateStatus(order.id, status)}
                                            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                                              getStatusColor(status).bg.replace('bg-', '').replace('100', '200')
                                            } ${getStatusColor(status).text} hover:opacity-90`}
                                          >
                                            {status}
                                          </button>
                                        ))}
                                      {order.status === 'Shipped' && (
                                        <button
                                          onClick={() => handleReceive(order.id)}
                                          className="btn-primary"
                                        >
                                          <CheckCircle className="w-4 h-4 mr-2" />
                                          Mark as Received
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                )}

                                {order.status === 'Delivered' && (
                                  <div className="border-t border-dashboard-border pt-4">
                                    <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-200">
                                      <CheckCircle className="w-5 h-5 text-green-600" />
                                      <span className="text-green-800 font-medium">Order delivered on {formatDate(order.actual_delivery || order.updated_at)}</span>
                                    </div>
                                  </div>
                                )}

                                {order.status === 'Cancelled' && (
                                  <div className="border-t border-dashboard-border pt-4">
                                    <div className="flex items-center gap-2 p-3 bg-gray-100 rounded-lg border border-gray-200">
                                      <XCircle className="w-5 h-5 text-gray-500" />
                                      <span className="text-gray-600 font-medium">Order cancelled</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Create Order Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/50" onClick={() => setShowCreateModal(false)} />
            <div className="relative bg-dashboard-card rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-4 border-b border-dashboard-border">
                <h2 className="text-xl font-semibold text-gray-900">Create Purchase Order</h2>
                <button onClick={() => setShowCreateModal(false)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <form onSubmit={handleCreateOrder} className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="supplier_id" className="label">Supplier *</label>
                    <select id="supplier_id" name="supplier_id" required className="input">
                      <option value="">Select supplier</option>
                      {suppliers.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="expected_delivery" className="label">Expected Delivery Date *</label>
                    <input id="expected_delivery" name="expected_delivery" type="date" required className="input" defaultValue={new Date(Date.now() + 7*24*60*60*1000).toISOString().split('T')[0]} />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium text-gray-900">Order Items</h3>
                    <button type="button" onClick={handleAddItem} className="btn-secondary text-sm">
                      <Plus className="w-4 h-4 mr-1" />
                      Add Item
                    </button>
                  </div>
                  <div className="space-y-3">
                    {newOrderItems.map((item, index) => (
                      <div key={index} className="flex flex-col sm:flex-row gap-3 p-3 bg-gray-50 rounded-lg border border-dashboard-border">
                        <div className="flex-1">
                          <label className="label">Product</label>
                          <select
                            value={item.product_id}
                            onChange={(e) => {
                              const product = products.find(p => p.id === parseInt(e.target.value));
                              handleItemChange(index, 'product_id', parseInt(e.target.value));
                              if (product) handleItemChange(index, 'unit_price', product.unit_price);
                            }}
                            className="input"
                          >
                            <option value={0}>Select product</option>
                            {products.map(p => (
                              <option key={p.id} value={p.id}>{p.name} ({p.sku}) - ${p.unit_price.toFixed(2)}</option>
                            ))}
                          </select>
                        </div>
                        <div className="w-32">
                          <label className="label">Quantity</label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => handleItemChange(index, 'quantity', parseInt(e.target.value))}
                            className="input"
                          />
                        </div>
                        <div className="w-40">
                          <label className="label">Unit Price</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unit_price}
                            onChange={(e) => handleItemChange(index, 'unit_price', parseFloat(e.target.value))}
                            className="input"
                          />
                        </div>
                        <div className="flex items-end">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(index)}
                            className="p-2 rounded-lg hover:bg-red-50 text-red-500"
                            title="Remove item"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  {newOrderItems.length > 0 && (
                    <div className="text-right mt-3">
                      <p className="text-sm font-medium text-gray-900">
                        Total: ${newOrderItems.reduce((sum, item) => sum + item.quantity * item.unit_price, 0).toFixed(2)}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-dashboard-border">
                  <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Purchase Order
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