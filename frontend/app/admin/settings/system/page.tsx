"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function AdminSystemSettingsPage() {
  const [settings, setSettings] = useState({
    applications_open: true,
    application_deadline: '2025-09-30T23:59:59.999Z'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  useEffect(() => {
    // Admin guard
    try {
      const uStr = localStorage.getItem('user');
      if (!uStr) { window.location.href = '/login'; return; }
      const u = JSON.parse(uStr);
      if (!u || (u.role !== 'admin' && u.role !== 'osto')) window.location.href = '/';
    } catch {}
  }, []);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
        const res = await fetch(`${apiBase}/settings`);
        if (res.ok) {
          const data = await res.json();
          setSettings(data);
        }
      } catch (error) {
        console.error('Failed to fetch settings:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const updateSetting = async (key: string, value: any) => {
    if (!token) return;
    setSaving(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const res = await fetch(`${apiBase}/settings/${key}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ value })
      });

      if (res.ok) {
        setSettings(prev => ({ ...prev, [key]: value }));
        setMessage('Settings updated successfully!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        throw new Error('Failed to update setting');
      }
    } catch (error) {
      setMessage('Failed to update settings');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const initializeSettings = async () => {
    if (!token) return;
    setSaving(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const res = await fetch(`${apiBase}/settings/init`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (res.ok) {
        setMessage('Default settings initialized!');
        setTimeout(() => setMessage(''), 3000);
        // Refresh settings
        window.location.reload();
      } else {
        throw new Error('Failed to initialize settings');
      }
    } catch (error) {
      setMessage('Failed to initialize settings');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      {/* Back Button */}
      <div className="mb-6">
        <Link href="/admin" className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-gray-500 to-gray-600 text-white px-4 py-2 font-medium hover:from-gray-600 hover:to-gray-700 transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105">
          ← Back to Dashboard
        </Link>
      </div>

      {/* Header */}
      <div className="rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white p-6 shadow-lg mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold mb-2">System Settings</h1>
            <p className="text-blue-100 opacity-90">Control application status and system-wide settings.</p>
          </div>
          <div className="text-4xl">⚙️</div>
        </div>
      </div>

      {/* Message */}
      {message && (
        <div className={`mb-6 p-4 rounded-lg ${
          message.includes('success') || message.includes('initialized')
            ? 'bg-green-50 text-green-800 border border-green-200'
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {message}
        </div>
      )}

      {/* Settings Cards */}
      <div className="space-y-6">
        {/* Application Status Control */}
        <div className="rounded-xl border bg-white dark:bg-gray-800 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Application Status</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Control whether students can submit new applications</p>
            </div>
            <div className="text-2xl">📝</div>
          </div>
          
          <div className="flex items-center gap-4">
            <button
              onClick={() => updateSetting('applications_open', true)}
              disabled={saving || loading}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                settings.applications_open
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-green-100'
              } ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              ✅ Open
            </button>
            <button
              onClick={() => updateSetting('applications_open', false)}
              disabled={saving || loading}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                !settings.applications_open
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-red-100'
              } ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              ❌ Closed
            </button>
          </div>
          
          <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Current Status: <span className={`font-semibold ${
                settings.applications_open ? 'text-green-600' : 'text-red-600'
              }`}>
                {loading ? 'Loading...' : (settings.applications_open ? 'Open' : 'Closed')}
              </span>
            </p>
          </div>
        </div>

        {/* Application Deadline */}
        <div className="rounded-xl border bg-white dark:bg-gray-800 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Application Deadline</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Set the final deadline for application submissions</p>
            </div>
            <div className="text-2xl">📅</div>
          </div>
          
          <div className="space-y-4">
            <input
              type="datetime-local"
              value={settings.application_deadline ? new Date(settings.application_deadline).toISOString().slice(0, 16) : ''}
              onChange={(e) => {
                const newDeadline = new Date(e.target.value).toISOString();
                updateSetting('application_deadline', newDeadline);
              }}
              disabled={saving || loading}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
            
            <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Current Deadline: <span className="font-semibold text-blue-600">
                  {loading ? 'Loading...' : new Date(settings.application_deadline).toLocaleString()}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Initialize Settings */}
        <div className="rounded-xl border bg-white dark:bg-gray-800 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Initialize Default Settings</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Reset to default system settings if needed</p>
            </div>
            <div className="text-2xl">🔄</div>
          </div>
          
          <button
            onClick={initializeSettings}
            disabled={saving}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Initializing...' : 'Initialize Default Settings'}
          </button>
        </div>
      </div>
    </main>
  );
}
