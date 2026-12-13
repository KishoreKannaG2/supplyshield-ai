import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import {
  User,
  Bell,
  Shield,
  Database,
  Palette,
  Download,
  RefreshCw,
  Save,
  Eye,
  EyeOff,
} from 'lucide-react';

export default function Settings() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'notifications' | 'security' | 'data' | 'appearance'>('profile');
  const [isSaving, setIsSaving] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [profile, setProfile] = useState({
    name: '',
    email: user?.email || '',
    timezone: 'UTC',
    language: 'en',
  });

  const [notifications, setNotifications] = useState({
    email_alerts: true,
    stockout_alerts: true,
    reorder_alerts: true,
    delivery_alerts: true,
    forecast_alerts: false,
    weekly_digest: true,
  });

  const [security, setSecurity] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
    two_factor: false,
    session_timeout: 30,
  });

  const [appearance, setAppearance] = useState({
    theme: 'system',
    compact_mode: false,
    show_charts: true,
  });

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'data', label: 'Data & Backup', icon: Database },
    { id: 'appearance', label: 'Appearance', icon: Palette },
  ];

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    // In a real app, this would call an API
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsSaving(false);
    alert('Profile saved successfully!');
  };

  const handleNotificationSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsSaving(false);
    alert('Notification preferences saved!');
  };

  const handleSecuritySave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (security.new_password && security.new_password !== security.confirm_password) {
      alert('New passwords do not match');
      return;
    }
    if (security.new_password && security.new_password.length < 6) {
      alert('Password must be at least 6 characters');
      return;
    }
    setIsSaving(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsSaving(false);
    setSecurity({ ...security, current_password: '', new_password: '', confirm_password: '' });
    alert('Security settings updated!');
  };

  const handleExportData = async () => {
    alert('Data export functionality would be implemented here.');
  };

  const handleImportData = async () => {
    alert('Data import functionality would be implemented here.');
  };

  const handleThemeChange = (theme: string) => {
    setAppearance(prev => ({ ...prev, theme }));
    // Apply theme
    if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500 mt-1">Manage your account and application preferences</p>
      </div>

      <div className="card">
        <div className="flex flex-col lg:flex-row">
          {/* Sidebar */}
          <div className="lg:w-48 border-r border-dashboard-border">
            <nav className="p-4 space-y-1" aria-label="Settings tabs">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <tab.icon className="w-5 h-5 flex-shrink-0" />
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Content */}
          <div className="flex-1 p-6 lg:p-8 overflow-y-auto">
            {/* Profile Tab */}
            {activeTab === 'profile' && (
              <form onSubmit={handleProfileSave} className="space-y-6 max-w-2xl">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-full bg-primary-100 flex items-center justify-center">
                    <User className="w-10 h-10 text-primary-600" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">Profile Information</h2>
                    <p className="text-gray-500">Manage your personal information</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="name" className="label">Full Name</label>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      value={profile.name}
                      onChange={(e) => setProfile(prev => ({ ...prev, name: e.target.value }))}
                      className="input"
                      placeholder="John Doe"
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="label">Email Address</label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile(prev => ({ ...prev, email: e.target.value }))}
                      className="input"
                      disabled
                    />
                    <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="timezone" className="label">Timezone</label>
                    <select
                      id="timezone"
                      value={profile.timezone}
                      onChange={(e) => setProfile(prev => ({ ...prev, timezone: e.target.value }))}
                      className="input"
                    >
                      <option value="UTC">UTC</option>
                      <option value="America/New_York">Eastern Time (ET)</option>
                      <option value="America/Chicago">Central Time (CT)</option>
                      <option value="America/Denver">Mountain Time (MT)</option>
                      <option value="America/Los_Angeles">Pacific Time (PT)</option>
                      <option value="Europe/London">London (GMT/BST)</option>
                      <option value="Europe/Paris">Paris (CET/CEST)</option>
                      <option value="Asia/Tokyo">Tokyo (JST)</option>
                      <option value="Asia/Shanghai">Shanghai (CST)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="language" className="label">Language</label>
                    <select
                      id="language"
                      value={profile.language}
                      onChange={(e) => setProfile(prev => ({ ...prev, language: e.target.value }))}
                      className="input"
                    >
                      <option value="en">English</option>
                      <option value="es">Spanish</option>
                      <option value="fr">French</option>
                      <option value="de">German</option>
                      <option value="zh">Chinese</option>
                      <option value="ja">Japanese</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-dashboard-border">
                  <button type="submit" className="btn-primary" disabled={isSaving}>
                    {isSaving ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Saving...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Save className="w-4 h-4" />
                        Save Changes
                      </span>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* Notifications Tab */}
            {activeTab === 'notifications' && (
              <form onSubmit={handleNotificationSave} className="space-y-6 max-w-2xl">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Notification Preferences</h2>
                  <p className="text-gray-500">Choose which notifications you want to receive</p>
                </div>

                <div className="space-y-4">
                  {[
                    { key: 'email_alerts', label: 'Email Alerts', description: 'Receive notifications via email' },
                    { key: 'stockout_alerts', label: 'Stockout Alerts', description: 'Critical alerts when products are at risk of stockout' },
                    { key: 'reorder_alerts', label: 'Reorder Recommendations', description: 'Notifications when products need reordering' },
                    { key: 'delivery_alerts', label: 'Delivery Updates', description: 'Track purchase order deliveries and delays' },
                    { key: 'forecast_alerts', label: 'Forecast Updates', description: 'Weekly demand forecast summaries' },
                    { key: 'weekly_digest', label: 'Weekly Digest', description: 'Summary of inventory status and key metrics' },
                  ].map((item) => (
                    <div key={item.key} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-4">
                        <input
                          type="checkbox"
                          id={item.key}
                          checked={notifications[item.key as keyof typeof notifications]}
                          onChange={(e) => setNotifications(prev => ({ ...prev, [item.key]: e.target.checked }))}
                          className="w-5 h-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                        <div>
                          <label htmlFor={item.key} className="font-medium text-gray-900">{item.label}</label>
                          <p className="text-sm text-gray-500">{item.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end pt-4 border-t border-dashboard-border">
                  <button type="submit" className="btn-primary" disabled={isSaving}>
                    {isSaving ? 'Saving...' : <span className="flex items-center gap-2"><Save className="w-4 h-4" />Save Preferences</span>}
                  </button>
                </div>
              </form>
            )}

            {/* Security Tab */}
            {activeTab === 'security' && (
              <form onSubmit={handleSecuritySave} className="space-y-6 max-w-2xl">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Security Settings</h2>
                  <p className="text-gray-500">Manage your password and authentication settings</p>
                </div>

                <div className="border-t border-dashboard-border pt-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Change Password</h3>
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="current_password" className="label">Current Password</label>
                      <div className="relative">
                        <input
                          id="current_password"
                          type={showCurrentPassword ? 'text' : 'password'}
                          value={security.current_password}
                          onChange={(e) => setSecurity(prev => ({ ...prev, current_password: e.target.value }))}
                          className="input pr-10"
                          placeholder="••••••••"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                        >
                          {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="new_password" className="label">New Password</label>
                      <div className="relative">
                        <input
                          id="new_password"
                          type={showNewPassword ? 'text' : 'password'}
                          value={security.new_password}
                          onChange={(e) => setSecurity(prev => ({ ...prev, new_password: e.target.value }))}
                          className="input pr-10"
                          placeholder="••••••••"
                          minLength={6}
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                        >
                          {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="confirm_password" className="label">Confirm New Password</label>
                      <div className="relative">
                        <input
                          id="confirm_password"
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={security.confirm_password}
                          onChange={(e) => setSecurity(prev => ({ ...prev, confirm_password: e.target.value }))}
                          className="input pr-10"
                          placeholder="••••••••"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                        >
                          {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-dashboard-border pt-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Two-Factor Authentication</h3>
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">Two-Factor Authentication</p>
                      <p className="text-sm text-gray-500">Add an extra layer of security to your account</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={security.two_factor}
                        onChange={(e) => setSecurity(prev => ({ ...prev, two_factor: e.target.checked }))}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                </div>

                <div className="border-t border-dashboard-border pt-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Session Timeout</h3>
                  <div className="flex items-center gap-4">
                    <select
                      value={security.session_timeout}
                      onChange={(e) => setSecurity(prev => ({ ...prev, session_timeout: parseInt(e.target.value) }))}
                      className="input w-auto"
                    >
                      <option value={15}>15 minutes</option>
                      <option value={30}>30 minutes</option>
                      <option value={60}>1 hour</option>
                      <option value={120}>2 hours</option>
                      <option value={480}>8 hours</option>
                    </select>
                    <span className="text-sm text-gray-500">Auto-logout after inactivity</span>
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-dashboard-border">
                  <button type="submit" className="btn-primary" disabled={isSaving}>
                    {isSaving ? 'Saving...' : <span className="flex items-center gap-2"><Save className="w-4 h-4" />Save Security Settings</span>}
                  </button>
                </div>
              </form>
            )}

            {/* Data Tab */}
            {activeTab === 'data' && (
              <div className="space-y-6 max-w-2xl">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Data Management</h2>
                  <p className="text-gray-500">Export, import, and manage your data</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="card p-6 border-2 border-dashboard-border hover:border-primary-300 transition-colors">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="p-3 rounded-xl bg-blue-100">
                        <Download className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">Export Data</h3>
                        <p className="text-sm text-gray-500">Download your data as CSV or JSON</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <button onClick={handleExportData} className="btn-secondary w-full justify-start">
                        Export Products
                      </button>
                      <button onClick={handleExportData} className="btn-secondary w-full justify-start">
                        Export Suppliers
                      </button>
                      <button onClick={handleExportData} className="btn-secondary w-full justify-start">
                        Export Purchase Orders
                      </button>
                      <button onClick={handleExportData} className="btn-secondary w-full justify-start">
                        Export All Data (JSON)
                      </button>
                    </div>
                  </div>

                  <div className="card p-6 border-2 border-dashboard-border hover:border-primary-300 transition-colors">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="p-3 rounded-xl bg-green-100">
                        <RefreshCw className="w-6 h-6 text-green-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">Import Data</h3>
                        <p className="text-sm text-gray-500">Import data from CSV or JSON files</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <button onClick={handleImportData} className="btn-secondary w-full justify-start">
                        Import Products (CSV)
                      </button>
                      <button onClick={handleImportData} className="btn-secondary w-full justify-start">
                        Import Suppliers (CSV)
                      </button>
                      <button onClick={handleImportData} className="btn-secondary w-full justify-start">
                        Import from JSON Backup
                      </button>
                    </div>
                  </div>
                </div>

                <div className="card p-6 border-2 border-red-200 bg-red-50">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-red-100">
                      <Shield className="w-6 h-6 text-red-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">Danger Zone</h3>
                      <p className="text-sm text-gray-500">Irreversible actions</p>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-3">
                    <button className="btn-danger">Delete All Data</button>
                    <button className="btn-secondary">Reset to Demo Data</button>
                  </div>
                </div>
              </div>
            )}

            {/* Appearance Tab */}
            {activeTab === 'appearance' && (
              <form className="space-y-6 max-w-2xl">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Appearance</h2>
                  <p className="text-gray-500">Customize how SupplyShield AI looks</p>
                </div>

                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Theme</h3>
                    <div className="grid grid-cols-3 gap-4">
                      {[
                        { value: 'light', label: 'Light', icon: '☀️' },
                        { value: 'dark', label: 'Dark', icon: '🌙' },
                        { value: 'system', label: 'System', icon: '💻' },
                      ].map((theme) => (
                        <button
                          key={theme.value}
                          type="button"
                          onClick={() => handleThemeChange(theme.value)}
                          className={`p-4 rounded-xl border-2 transition-colors text-center ${
                            appearance.theme === theme.value
                              ? 'border-primary-500 bg-primary-50'
                              : 'border-dashboard-border hover:border-primary-300'
                          }`}
                        >
                          <span className="text-3xl block mb-2">{theme.icon}</span>
                          <span className="font-medium text-gray-900">{theme.label}</span>
                          <span className="text-xs text-gray-500 block mt-1">
                            {theme.value === 'system' ? 'Follows OS' : `${theme.value.charAt(0).toUpperCase() + theme.value.slice(1)} mode`}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-dashboard-border pt-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Display Options</h3>
                    <div className="space-y-4">
                      <label className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium text-gray-900">Compact Mode</p>
                          <p className="text-sm text-gray-500">Reduce spacing for more content on screen</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={appearance.compact_mode}
                          onChange={(e) => setAppearance(prev => ({ ...prev, compact_mode: e.target.checked }))}
                          className="w-5 h-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                      </label>

                      <label className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium text-gray-900">Show Charts</p>
                          <p className="text-sm text-gray-500">Display charts and visualizations on dashboard</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={appearance.show_charts}
                          onChange={(e) => setAppearance(prev => ({ ...prev, show_charts: e.target.checked }))}
                          className="w-5 h-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="border-t border-dashboard-border pt-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Data Density</h3>
                    <div className="flex gap-4">
                      {['comfortable', 'compact', 'condensed'].map((density) => (
                        <button
                          key={density}
                          type="button"
                          className={`flex-1 p-4 rounded-xl border-2 transition-colors text-center ${
                            density === 'comfortable'
                              ? 'border-primary-500 bg-primary-50'
                              : 'border-dashboard-border hover:border-primary-300'
                          }`}
                        >
                          <span className="font-medium text-gray-900 capitalize">{density}</span>
                          <span className="text-xs text-gray-500 block mt-1">
                            {density === 'comfortable' ? 'Default spacing' : density === 'compact' ? 'Reduced spacing' : 'Minimal spacing'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-dashboard-border">
                  <button type="submit" className="btn-primary">
                    <Save className="w-4 h-4 mr-2" />
                    Save Appearance
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Account Actions */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Account Actions</h3>
        <div className="flex flex-wrap gap-4">
          <button onClick={logout} className="btn-danger">
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Sign Out
          </button>
          <button className="btn-secondary">
            <Download className="w-4 h-4 mr-2" />
            Download My Data
          </button>
          <button className="btn-secondary">
            <RefreshCw className="w-4 h-4 mr-2" />
            Reset Preferences
          </button>
        </div>
      </div>
    </div>
  );
}