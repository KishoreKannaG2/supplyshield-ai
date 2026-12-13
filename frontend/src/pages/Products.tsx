import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { ProductResponse, ProductCreate } from '../types/api';
import {
  Plus,
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  Download,
  RefreshCw,
} from 'lucide-react';

export default function Products() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' }>({
    key: 'name',
    direction: 'asc',
  });

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, [search, categoryFilter, riskFilter]);

  const fetchProducts = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (categoryFilter) params.append('category', categoryFilter);
      if (riskFilter) params.append('risk_filter', riskFilter);

      const response = await api.get(`/products?${params.toString()}`);
      setProducts(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load products');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await api.get('/products/categories/list');
      setCategories(response.data);
    } catch (err) {
      console.error('Failed to fetch categories');
    }
  };

  const handleSort = (key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const sortedProducts = [...products].sort((a, b) => {
    const aVal = a[sortConfig.key as keyof ProductResponse];
    const bVal = b[sortConfig.key as keyof ProductResponse];
    if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  const getRiskCategory = (product: ProductResponse): string => {
    const avgDemand = product.average_daily_demand || 1;
    const leadTime = product.lead_time_days;
    const safetyStock = product.safety_stock || 0;
    const reorderPoint = (avgDemand * leadTime) + safetyStock;
    const daysUntil = product.current_stock / avgDemand;

    if (daysUntil <= 0) return 'CRITICAL';
    if (daysUntil <= leadTime) return 'CRITICAL';
    if (daysUntil <= leadTime + 3) return 'HIGH';
    if (daysUntil <= leadTime + 7) return 'MEDIUM';
    return 'LOW';
  };

  const getRiskBadge = (risk: string) => {
    const badges: Record<string, string> = {
      CRITICAL: 'badge-critical',
      HIGH: 'badge-high',
      MEDIUM: 'badge-medium',
      LOW: 'badge-low',
    };
    return badges[risk] || 'badge-low';
  };

  const handleCreateProduct = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const product: ProductCreate = {
      name: formData.get('name') as string,
      category: formData.get('category') as string || undefined,
      sku: formData.get('sku') as string,
      current_stock: parseFloat(formData.get('current_stock') as string) || 0,
      minimum_stock: parseFloat(formData.get('minimum_stock') as string) || 0,
      maximum_stock: parseFloat(formData.get('maximum_stock') as string) || 100,
      unit_price: parseFloat(formData.get('unit_price') as string) || 0,
      average_daily_demand: parseFloat(formData.get('average_daily_demand') as string) || 0,
      supplier_id: formData.get('supplier_id') ? parseInt(formData.get('supplier_id') as string) : undefined,
      lead_time_days: parseInt(formData.get('lead_time_days') as string) || 7,
      safety_stock: parseFloat(formData.get('safety_stock') as string) || 0,
    };

    try {
      await api.post('/products', product);
      fetchProducts();
      // Close modal
      const modal = document.getElementById('create-product-modal');
      if (modal) modal.classList.add('hidden');
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create product');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-gray-500 mt-1">Manage your inventory items</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-secondary" onClick={() => fetchProducts()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
          <button className="btn-primary" onClick={() => {
            const modal = document.getElementById('create-product-modal');
            if (modal) modal.classList.remove('hidden');
          }}>
            <Plus className="w-4 h-4 mr-2" />
            Add Product
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search products by name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`btn-secondary ${showFilters ? 'bg-primary-100 text-primary-700' : ''}`}
            >
              <Filter className="w-4 h-4 mr-2" />
              Filters
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="mt-4 flex flex-col sm:flex-row gap-4">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="input"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="input"
            >
              <option value="">All Risk Levels</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>
        )}
      </div>

      {/* Products Table */}
      <div className="table-container">
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary-500 border-t-transparent mx-auto" />
            <p className="mt-2 text-gray-500">Loading products...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-500">
            <p>{error}</p>
            <button onClick={fetchProducts} className="btn-primary mt-4">Retry</button>
          </div>
        ) : sortedProducts.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <p>No products found. <button onClick={() => {
              const modal = document.getElementById('create-product-modal');
              if (modal) modal.classList.remove('hidden');
            }} className="text-primary-600 hover:underline">Create your first product</button></p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="table-header">
                    <th onClick={() => handleSort('name')} className="cursor-pointer table-cell flex items-center gap-1">
                      Name
                      {sortConfig.key === 'name' && (
                        sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                      )}
                    </th>
                    <th onClick={() => handleSort('sku')} className="cursor-pointer table-cell flex items-center gap-1">
                      SKU
                      {sortConfig.key === 'sku' && (
                        sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                      )}
                    </th>
                    <th onClick={() => handleSort('category')} className="cursor-pointer table-cell flex items-center gap-1">
                      Category
                      {sortConfig.key === 'category' && (
                        sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                      )}
                    </th>
                    <th onClick={() => handleSort('current_stock')} className="cursor-pointer table-cell flex items-center gap-1">
                      Stock
                      {sortConfig.key === 'current_stock' && (
                        sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                      )}
                    </th>
                    <th className="table-cell">Risk</th>
                    <th onClick={() => handleSort('unit_price')} className="cursor-pointer table-cell flex items-center gap-1">
                      Unit Price
                      {sortConfig.key === 'unit_price' && (
                        sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                      )}
                    </th>
                    <th onClick={() => handleSort('average_daily_demand')} className="cursor-pointer table-cell flex items-center gap-1">
                      Avg Daily Demand
                      {sortConfig.key === 'average_daily_demand' && (
                        sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                      )}
                    </th>
                    <th className="table-cell">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedProducts.map((product) => {
                    const risk = getRiskCategory(product);
                    return (
                      <tr key={product.id} className="table-row">
                        <td className="table-cell">
                          <Link to={`/products/${product.id}`} className="font-medium text-gray-900 hover:text-primary-600">
                            {product.name}
                          </Link>
                        </td>
                        <td className="table-cell font-mono text-sm text-gray-500">{product.sku}</td>
                        <td className="table-cell">
                          <span className="badge bg-gray-100 text-gray-700">{product.category || 'Uncategorized'}</span>
                        </td>
                        <td className="table-cell">
                          <div className="flex items-center gap-2">
                            <span className={product.current_stock <= product.minimum_stock ? 'text-red-600 font-medium' : ''}>
                              {product.current_stock.toLocaleString()}
                            </span>
                            <span className="text-gray-400 text-sm">/ {product.maximum_stock.toLocaleString()}</span>
                          </div>
                        </td>
                        <td className="table-cell">
                          <span className={getRiskBadge(risk)}>{risk}</span>
                        </td>
                        <td className="table-cell">${product.unit_price.toFixed(2)}</td>
                        <td className="table-cell">{product.average_daily_demand.toFixed(1)}/day</td>
                        <td className="table-cell">
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/products/${product.id}`}
                              className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
                              title="View details"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-dashboard-border flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing {sortedProducts.length} of {products.length} products
              </p>
            </div>
          </>
        )}
      </div>

      {/* Create Product Modal */}
      <div id="create-product-modal" className="fixed inset-0 z-50 hidden overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50" onClick={() => {
            const modal = document.getElementById('create-product-modal');
            if (modal) modal.classList.add('hidden');
          }} />
          <div className="relative bg-dashboard-card rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-dashboard-border">
              <h2 className="text-xl font-semibold text-gray-900">Create New Product</h2>
              <button
                onClick={() => {
                  const modal = document.getElementById('create-product-modal');
                  if (modal) modal.classList.add('hidden');
                }}
                className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleCreateProduct} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="name" className="label">Product Name *</label>
                  <input id="name" name="name" type="text" required className="input" placeholder="Smartphone X200" />
                </div>
                <div>
                  <label htmlFor="sku" className="label">SKU *</label>
                  <input id="sku" name="sku" type="text" required className="input" placeholder="ELEC-SMP-X200" />
                </div>
                <div>
                  <label htmlFor="category" className="label">Category</label>
                  <select id="category" name="category" className="input">
                    <option value="">Select category</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="supplier_id" className="label">Supplier</label>
                  <select id="supplier_id" name="supplier_id" className="input">
                    <option value="">Select supplier</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="current_stock" className="label">Current Stock *</label>
                  <input id="current_stock" name="current_stock" type="number" min="0" step="1" required className="input" defaultValue="0" />
                </div>
                <div>
                  <label htmlFor="minimum_stock" className="label">Minimum Stock *</label>
                  <input id="minimum_stock" name="minimum_stock" type="number" min="0" step="1" required className="input" defaultValue="0" />
                </div>
                <div>
                  <label htmlFor="maximum_stock" className="label">Maximum Stock *</label>
                  <input id="maximum_stock" name="maximum_stock" type="number" min="1" step="1" required className="input" defaultValue="100" />
                </div>
                <div>
                  <label htmlFor="safety_stock" className="label">Safety Stock</label>
                  <input id="safety_stock" name="safety_stock" type="number" min="0" step="0.1" className="input" defaultValue="0" />
                </div>
                <div>
                  <label htmlFor="unit_price" className="label">Unit Price *</label>
                  <input id="unit_price" name="unit_price" type="number" min="0" step="0.01" required className="input" defaultValue="0" />
                </div>
                <div>
                  <label htmlFor="average_daily_demand" className="label">Avg Daily Demand *</label>
                  <input id="average_daily_demand" name="average_daily_demand" type="number" min="0" step="0.1" required className="input" defaultValue="0" />
                </div>
                <div>
                  <label htmlFor="lead_time_days" className="label">Lead Time (days) *</label>
                  <input id="lead_time_days" name="lead_time_days" type="number" min="1" step="1" required className="input" defaultValue="7" />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-dashboard-border">
                <button
                  type="button"
                  onClick={() => {
                    const modal = document.getElementById('create-product-modal');
                    if (modal) modal.classList.add('hidden');
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Create Product
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}