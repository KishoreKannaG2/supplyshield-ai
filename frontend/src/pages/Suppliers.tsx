import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { SupplierResponse, SupplierCreate } from '../types/api';
import {
  Plus,
  Search,
  RefreshCw,
  Edit,
  Trash2,
  Truck,
  Star,
  Clock,
  ExternalLink,
} from 'lucide-react';

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState<SupplierResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierResponse | null>(null);

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/suppliers');
      setSuppliers(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load suppliers');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const supplier: SupplierCreate = {
      name: formData.get('name') as string,
      contact_email: formData.get('contact_email') as string || undefined,
      contact_phone: formData.get('contact_phone') as string || undefined,
      average_delivery_time: parseFloat(formData.get('average_delivery_time') as string) || 7,
      promised_lead_time: parseFloat(formData.get('promised_lead_time') as string) || 7,
      reliability_score: parseFloat(formData.get('reliability_score') as string) || 1,
    };

    try {
      await api.post('/suppliers', supplier);
      fetchSuppliers();
      setShowCreateModal(false);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create supplier');
    }
  };

  const handleUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingSupplier) return;

    const formData = new FormData(e.currentTarget);
    try {
      await api.put(`/suppliers/${editingSupplier.id}`, {
        name: formData.get('name'),
        contact_email: formData.get('contact_email') || undefined,
        contact_phone: formData.get('contact_phone') || undefined,
        average_delivery_time: parseFloat(formData.get('average_delivery_time') as string) || 7,
        promised_lead_time: parseFloat(formData.get('promised_lead_time') as string) || 7,
        reliability_score: parseFloat(formData.get('reliability_score') as string) || 1,
      });
      fetchSuppliers();
      setEditingSupplier(null);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update supplier');
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this supplier?')) {
      try {
        await api.delete(`/suppliers/${id}`);
        fetchSuppliers();
      } catch (err: any) {
        alert(err.response?.data?.detail || 'Failed to delete supplier');
      }
    }
  };

  const getReliabilityColor = (score: number) => {
    if (score >= 0.9) return 'text-green-600 bg-green-100';
    if (score >= 0.8) return 'text-yellow-600 bg-yellow-100';
    if (score >= 0.7) return 'text-orange-600 bg-orange-100';
    return 'text-red-600 bg-red-100';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Suppliers</h1>
          <p className="text-gray-500 mt-1">Manage your supplier relationships</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-secondary" onClick={fetchSuppliers}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
          <button className="btn-primary" onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Supplier
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="card p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search suppliers by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      {/* Suppliers Table */}
      <div className="table-container">
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary-500 border-t-transparent mx-auto" />
            <p className="mt-2 text-gray-500">Loading suppliers...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-500">
            <p>{error}</p>
            <button onClick={fetchSuppliers} className="btn-primary mt-4">Retry</button>
          </div>
        ) : suppliers.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <Truck className="w-12 h-12 mx-auto text-gray-300 mb-4" />
            <p>No suppliers found. <button onClick={() => setShowCreateModal(true)} className="text-primary-600 hover:underline">Create your first supplier</button></p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="table-header">
                    <th className="table-cell">Name</th>
                    <th className="table-cell">Contact</th>
                    <th className="table-cell">Reliability</th>
                    <th className="table-cell">Avg Delivery</th>
                    <th className="table-cell">Promised Lead Time</th>
                    <th className="table-cell">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliers
                    .filter((s) => s.name.toLowerCase().includes(search.toLowerCase()))
                    .map((supplier) => (
                      <tr key={supplier.id} className="table-row">
                        <td className="table-cell">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
                              <Truck className="w-5 h-5 text-primary-600" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{supplier.name}</p>
                              <p className="text-sm text-gray-500">ID: {supplier.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="table-cell">
                          <div className="space-y-1">
                            {supplier.contact_email && (
                              <p className="text-sm text-gray-600">{supplier.contact_email}</p>
                            )}
                            {supplier.contact_phone && (
                              <p className="text-sm text-gray-500">{supplier.contact_phone}</p>
                            )}
                            {!supplier.contact_email && !supplier.contact_phone && (
                              <p className="text-sm text-gray-400">No contact info</p>
                            )}
                          </div>
                        </td>
                        <td className="table-cell">
                          <div className="flex items-center gap-2">
                            <Star className="w-4 h-4 fill-current" />
                            <span className={`font-medium badge ${getReliabilityColor(supplier.reliability_score)}`}>
                              {(supplier.reliability_score * 100).toFixed(0)}%
                            </span>
                          </div>
                        </td>
                        <td className="table-cell">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-gray-400" />
                            <span>{supplier.average_delivery_time.toFixed(1)} days</span>
                          </div>
                        </td>
                        <td className="table-cell">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-gray-400" />
                            <span>{supplier.promised_lead_time.toFixed(1)} days</span>
                          </div>
                        </td>
                        <td className="table-cell">
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/suppliers/${supplier.id}`}
                              className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
                              title="View details"
                            >
                              <ExternalLink className="w-5 h-5" />
                            </Link>
                            <button
                              onClick={() => setEditingSupplier(supplier)}
                              className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
                              title="Edit"
                            >
                              <Edit className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => handleDelete(supplier.id)}
                              className="p-2 rounded-lg hover:bg-red-50 text-red-500 hover:text-red-700 transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t border-dashboard-border">
              <p className="text-sm text-gray-500">
                Showing {suppliers.filter((s) => s.name.toLowerCase().includes(search.toLowerCase())).length} of {suppliers.length} suppliers
              </p>
            </div>
          </>
        )}
      </div>

      {/* Create Supplier Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/50" onClick={() => setShowCreateModal(false)} />
            <div className="relative bg-dashboard-card rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-4 border-b border-dashboard-border">
                <h2 className="text-xl font-semibold text-gray-900">Create New Supplier</h2>
                <button onClick={() => setShowCreateModal(false)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <form onSubmit={handleCreate} className="p-6 space-y-4">
                <div>
                  <label htmlFor="name" className="label">Supplier Name *</label>
                  <input id="name" name="name" type="text" required className="input" placeholder="Global Electronics Inc." />
                </div>
                <div>
                  <label htmlFor="contact_email" className="label">Contact Email</label>
                  <input id="contact_email" name="contact_email" type="email" className="input" placeholder="contact@supplier.com" />
                </div>
                <div>
                  <label htmlFor="contact_phone" className="label">Contact Phone</label>
                  <input id="contact_phone" name="contact_phone" type="text" className="input" placeholder="+1 555-123-4567" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="average_delivery_time" className="label">Avg Delivery Time (days) *</label>
                    <input id="average_delivery_time" name="average_delivery_time" type="number" min="0" step="0.1" required defaultValue="7" className="input" />
                  </div>
                  <div>
                    <label htmlFor="promised_lead_time" className="label">Promised Lead Time (days) *</label>
                    <input id="promised_lead_time" name="promised_lead_time" type="number" min="0" step="0.1" required defaultValue="7" className="input" />
                  </div>
                </div>
                <div>
                  <label htmlFor="reliability_score" className="label">Reliability Score (0-1) *</label>
                  <input id="reliability_score" name="reliability_score" type="number" min="0" max="1" step="0.01" required defaultValue="1" className="input" />
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-dashboard-border">
                  <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    Create Supplier
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Supplier Modal */}
      {editingSupplier && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/50" onClick={() => setEditingSupplier(null)} />
            <div className="relative bg-dashboard-card rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-4 border-b border-dashboard-border">
                <h2 className="text-xl font-semibold text-gray-900">Edit Supplier</h2>
                <button onClick={() => setEditingSupplier(null)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <form onSubmit={handleUpdate} className="p-6 space-y-4">
                <div>
                  <label htmlFor="edit_name" className="label">Supplier Name</label>
                  <input id="edit_name" name="name" type="text" defaultValue={editingSupplier.name} required className="input" />
                </div>
                <div>
                  <label htmlFor="edit_contact_email" className="label">Contact Email</label>
                  <input id="edit_contact_email" name="contact_email" type="email" defaultValue={editingSupplier.contact_email || ''} className="input" />
                </div>
                <div>
                  <label htmlFor="edit_contact_phone" className="label">Contact Phone</label>
                  <input id="edit_contact_phone" name="contact_phone" type="text" defaultValue={editingSupplier.contact_phone || ''} className="input" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="edit_average_delivery_time" className="label">Avg Delivery Time (days)</label>
                    <input id="edit_average_delivery_time" name="average_delivery_time" type="number" min="0" step="0.1" defaultValue={editingSupplier.average_delivery_time} className="input" />
                  </div>
                  <div>
                    <label htmlFor="edit_promised_lead_time" className="label">Promised Lead Time (days)</label>
                    <input id="edit_promised_lead_time" name="promised_lead_time" type="number" min="0" step="0.1" defaultValue={editingSupplier.promised_lead_time} className="input" />
                  </div>
                </div>
                <div>
                  <label htmlFor="edit_reliability_score" className="label">Reliability Score (0-1)</label>
                  <input id="edit_reliability_score" name="reliability_score" type="number" min="0" max="1" step="0.01" defaultValue={editingSupplier.reliability_score} className="input" />
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-dashboard-border">
                  <button type="button" onClick={() => setEditingSupplier(null)} className="btn-secondary">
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