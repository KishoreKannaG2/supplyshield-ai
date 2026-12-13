import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { ProductResponse, ForecastResult } from '../types/api';
import {
  Download,
  RefreshCw,
  BarChart2,
  Info,
  ChevronLeft,
  ChevronRight,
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
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

export default function Forecasting() {
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [forecast, setForecast] = useState<ForecastResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [horizon, setHorizon] = useState(30);
  const [model, setModel] = useState<'auto' | 'arima' | 'exponential_smoothing'>('auto');
  const [error, setError] = useState<string | null>(null);
  const [productError, setProductError] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products');
      setProducts(response.data);
      if (response.data.length > 0 && !selectedProductId) {
        setSelectedProductId(response.data[0].id);
      }
    } catch (err: any) {
      setProductError(err.response?.data?.detail || 'Failed to load products');
    }
  };

  const handleGenerateForecast = async () => {
    if (!selectedProductId) return;

    setIsGenerating(true);
    setError(null);

    try {
      const response = await api.post('/forecast', {
        product_id: selectedProductId,
        horizon_days: horizon,
        model: model,
      });
      setForecast(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to generate forecast');
      setForecast(null);
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (selectedProductId) {
      handleGenerateForecast();
    }
  }, [selectedProductId, horizon, model]);

  const selectedProduct = products.find(p => p.id === selectedProductId);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getModelName = (model: string) => {
    switch (model) {
      case 'arima': return 'ARIMA';
      case 'exponential_smoothing': return 'Exponential Smoothing';
      default: return 'Auto (Best)';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Demand Forecasting</h1>
          <p className="text-gray-500 mt-1">Predict future demand using AI-powered models</p>
        </div>
      </div>

      {/* Controls */}
      <div className="card p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="label">Select Product</label>
            <select
              value={selectedProductId || ''}
              onChange={(e) => setSelectedProductId(e.target.value ? parseInt(e.target.value) : null)}
              className="input"
              disabled={isGenerating}
            >
              <option value="">Choose a product...</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.sku})
                </option>
              ))}
            </select>
            {productError && <p className="text-red-500 text-sm mt-1">{productError}</p>}
          </div>

          <div>
            <label className="label">Forecast Horizon</label>
            <select
              value={horizon}
              onChange={(e) => setHorizon(parseInt(e.target.value))}
              className="input"
              disabled={isGenerating}
            >
              <option value={7}>7 Days</option>
              <option value={14}>14 Days</option>
              <option value={30}>30 Days</option>
              <option value={60}>60 Days</option>
              <option value={90}>90 Days</option>
            </select>
          </div>

          <div>
            <label className="label">Model</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value as 'auto' | 'arima' | 'exponential_smoothing')}
              className="input"
              disabled={isGenerating}
            >
              <option value="auto">Auto (Best)</option>
              <option value="arima">ARIMA</option>
              <option value="exponential_smoothing">Exponential Smoothing</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={handleGenerateForecast}
              disabled={isGenerating || !selectedProductId}
              className="btn-primary w-full"
            >
              {isGenerating ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Generating...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <BarChart2 className="w-4 h-4" />
                  Generate Forecast
                </span>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            <Info className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Forecast Chart */}
      {forecast && selectedProduct && (
        <div className="chart-container">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                {selectedProduct.name} - {horizon}-Day Forecast
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                Model: <span className="font-medium">{getModelName(forecast.best_model)}</span>
                {forecast.arima_model_trained && forecast.exp_model_trained && (
                  <> | ARIMA MAE: {forecast.arima_mae?.toFixed(2)} | Exp. Smoothing MAE: {forecast.exp_mae?.toFixed(2)}</>
                )}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button className="btn-secondary">
                <Download className="w-4 h-4 mr-2" />
                Export Data
              </button>
            </div>
          </div>

          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={[
                  ...forecast.historical_dates.map((date, i) => ({
                    date,
                    type: 'Historical',
                    demand: forecast.historical_demand[i],
                    arima: null,
                    exp: null,
                    arimaLower: null,
                    arimaUpper: null,
                    expLower: null,
                    expUpper: null,
                  })),
                  ...forecast.forecast_dates.map((date, i) => ({
                    date,
                    type: 'Forecast',
                    demand: null,
                    arima: forecast.arima_forecast[i],
                    exp: forecast.exp_forecast[i],
                    arimaLower: forecast.arima_confidence?.lower[i] || null,
                    arimaUpper: forecast.arima_confidence?.upper[i] || null,
                    expLower: forecast.exp_confidence?.lower[i] || null,
                    expUpper: forecast.exp_confidence?.upper[i] || null,
                  })),
                ]}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value) => formatDate(value)}
                  tick={{ fontSize: 11, fill: '#666666' }}
                  axisLine={{ stroke: '#c2c2c2' }}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#666666' }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, 'dataMax + 20%']}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  }}
                  formatter={(value: number, name: string) => {
                    if (name === 'demand') return [value.toFixed(1), 'Historical Demand'];
                    if (name === 'arima') return [value.toFixed(1), 'ARIMA Forecast'];
                    if (name === 'exp') return [value.toFixed(1), 'Exp. Smoothing Forecast'];
                    return [value, name];
                  }}
                  labelFormatter={(value) => formatDate(value)}
                />
                <Legend />

                {/* Historical demand */}
                <Line
                  type="monotone"
                  dataKey="demand"
                  stroke="#257de0"
                  strokeWidth={2}
                  dot={{ r: 3, strokeWidth: 2 }}
                  name="Historical Demand"
                  connectNulls={true}
                />

                {/* ARIMA Forecast */}
                {forecast.arima_model_trained && (
                  <>
                    <Line
                      type="monotone"
                      dataKey="arima"
                      stroke="#f47230"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={{ r: 3, strokeWidth: 2 }}
                      name="ARIMA Forecast"
                      connectNulls={true}
                    />
                    {forecast.arima_confidence && (
                      <Area
                        type="monotone"
                        dataKey="arima"
                        data={[
                          ...forecast.forecast_dates.map((date, i) => ({
                            date,
                            arimaLower: forecast.arima_confidence!.lower[i],
                            arimaUpper: forecast.arima_confidence!.upper[i],
                          })),
                        ]}
                        stroke="#f47230"
                        fill="#f47230"
                        fillOpacity={0.1}
                        baseLine={{ x: 'date', y: 'arimaLower', type: 'monotone' }}
                      />
                    )}
                  </>
                )}

                {/* Exponential Smoothing Forecast */}
                {forecast.exp_model_trained && (
                  <>
                    <Line
                      type="monotone"
                      dataKey="exp"
                      stroke="#00b894"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={{ r: 3, strokeWidth: 2 }}
                      name="Exp. Smoothing Forecast"
                      connectNulls={true}
                    />
                    {forecast.exp_confidence && (
                      <Area
                        type="monotone"
                        dataKey="exp"
                        data={[
                          ...forecast.forecast_dates.map((date, i) => ({
                            date,
                            expLower: forecast.exp_confidence!.lower[i],
                            expUpper: forecast.exp_confidence!.upper[i],
                          })),
                        ]}
                        stroke="#00b894"
                        fill="#00b894"
                        fillOpacity={0.1}
                        baseLine={{ x: 'date', y: 'expLower', type: 'monotone' }}
                      />
                    )}
                  </>
                )}

                {/* Separator line between historical and forecast */}
                <ReferenceLine
                  x={forecast.historical_dates[forecast.historical_dates.length - 1]}
                  stroke="#94a3b8"
                  strokeDasharray="3 3"
                  label={{ value: 'Forecast Start', position: 'top', fill: '#94a3b8', fontSize: 11 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Legend & Info */}
          <div className="mt-4 flex flex-wrap gap-6 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded" style={{ backgroundColor: '#257de0' }} />
              <span>Historical Demand</span>
            </div>
            {forecast.arima_model_trained && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-1 border-t-2 border-dashed" style={{ borderColor: '#f47230' }} />
                <span>ARIMA Forecast</span>
              </div>
            )}
            {forecast.exp_model_trained && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-1 border-t-2 border-dashed" style={{ borderColor: '#00b894' }} />
                <span>Exp. Smoothing Forecast</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <div className="w-8 h-1 border-t-2 border-dashed" style={{ borderColor: '#94a3b8' }} />
              <span>Forecast Boundary</span>
            </div>
          </div>

          {/* Model Comparison */}
          {(forecast.arima_model_trained || forecast.exp_model_trained) && (
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-3">Model Performance Comparison</h4>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {forecast.arima_model_trained && (
                  <div className="p-3 bg-white rounded border border-dashboard-border">
                    <p className="text-sm text-gray-500">ARIMA MAE</p>
                    <p className="text-xl font-bold text-gray-900">{forecast.arima_mae?.toFixed(2) || 'N/A'}</p>
                  </div>
                )}
                {forecast.arima_model_trained && (
                  <div className="p-3 bg-white rounded border border-dashboard-border">
                    <p className="text-sm text-gray-500">ARIMA RMSE</p>
                    <p className="text-xl font-bold text-gray-900">{forecast.arima_rmse?.toFixed(2) || 'N/A'}</p>
                  </div>
                )}
                {forecast.exp_model_trained && (
                  <div className="p-3 bg-white rounded border border-dashboard-border">
                    <p className="text-sm text-gray-500">Exp. Smoothing MAE</p>
                    <p className="text-xl font-bold text-gray-900">{forecast.exp_mae?.toFixed(2) || 'N/A'}</p>
                  </div>
                )}
                {forecast.exp_model_trained && (
                  <div className="p-3 bg-white rounded border border-dashboard-border">
                    <p className="text-sm text-gray-500">Exp. Smoothing RMSE</p>
                    <p className="text-xl font-bold text-gray-900">{forecast.exp_rmse?.toFixed(2) || 'N/A'}</p>
                  </div>
                )}
              </div>
              <p className="mt-3 text-sm text-gray-500">
                Best model selected: <span className="font-medium capitalize">{forecast.best_model.replace('_', ' ')}</span>
                (based on MAE and RMSE on chronological holdout test set)
              </p>
            </div>
          )}

          {/* Forecast Note */}
          {forecast.note && (
            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start gap-2">
                <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-blue-800">{forecast.note}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {!selectedProduct && products.length > 0 && !forecast && (
        <div className="card p-12 text-center">
          <BarChart2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Select a product to generate forecast</h3>
          <p className="text-gray-500">Choose a product from the dropdown above and click Generate Forecast</p>
        </div>
      )}

      {!products.length && !isLoading && (
        <div className="card p-12 text-center">
          <BarChart2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No products available</h3>
          <p className="text-gray-500">Add products in the Products page to start forecasting</p>
        </div>
      )}
    </div>
  );
}