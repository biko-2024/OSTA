"use client";

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '../../lib/api';
import SidebarLink from '../../components/SidebarLink';

interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  status: 'unread' | 'read' | 'archived';
  action?: { label: string; url: string };
  related?: { applicationId?: string };
  priority: 'low' | 'normal' | 'high';
  createdAt: string;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    // Simple admin guard
    try {
      const uStr = localStorage.getItem('user');
      if (!uStr) {
        router.push('/login');
        return;
      }
      const user = JSON.parse(uStr);
      if (!user || !['admin', 'osto'].includes(user.role)) {
        router.push('/login');
        return;
      }
    } catch (e) {
      router.push('/login');
      return;
    }

    fetchStats();
    fetchNotifications();
    
    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  // Close notifications dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };

    if (showNotifications) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showNotifications]);

  const fetchStats = async () => {
    try {
      const response = await api.get('/admin/stats');
      setStats(response.data);
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message || 'Failed to load stats');
    } finally {
      setLoading(false);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await api.get('/notifications?status=unread&limit=10');
      setNotifications(response.data.notifications || []);
      setUnreadCount(response.data.unreadCount || 0);
    } catch (e) {
      console.error('Failed to fetch notifications:', e);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      await api.patch(`/notifications/${notificationId}/read`);
      setNotifications(prev => prev.map(n => 
        n._id === notificationId ? { ...n, status: 'read' as const } : n
      ));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (e) {
      console.error('Failed to mark notification as read:', e);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.post('/notifications/mark-all-read');
      setNotifications(prev => prev.map(n => ({ ...n, status: 'read' as const })));
      setUnreadCount(0);
      setShowNotifications(false);
    } catch (e) {
      console.error('Failed to mark all notifications as read:', e);
    }
  };


  const logout = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); window.location.href = '/'; };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      router.push(`/admin/applications?search=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      {/* Top bar */}
      <div className="rounded-xl border bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 px-4 sm:px-6 py-4 mb-6 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3 sm:gap-8">
          {/* Mobile menu button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden rounded-lg bg-white/70 dark:bg-gray-700/70 border border-blue-200 dark:border-blue-600 p-2 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
            aria-label="Toggle menu"
          >
            <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          
          <div className="font-bold text-lg text-gray-800 dark:text-gray-200">Admin Dashboard</div>
          <form onSubmit={handleSearchSubmit} className="hidden lg:block">
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search applications..."
                className="w-64 xl:w-96 pl-4 pr-10 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 transition-all"
              />
              <button type="submit" className="absolute inset-y-0 right-0 px-3 flex items-center text-gray-500 hover:text-blue-600">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>
            </div>
          </form>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="relative" ref={notificationRef}>
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative rounded-full border-2 border-blue-200 p-2 hover:bg-blue-50 hover:border-blue-300 dark:border-blue-700 dark:hover:bg-blue-900/20 transition-all duration-200" 
              aria-label="Notifications"
            >
              🔔
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center shadow-lg animate-pulse">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            
            {showNotifications && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-gray-800 border rounded-lg shadow-lg z-50">
                <div className="p-3 border-b flex items-center justify-between">
                  <h3 className="font-semibold">Notifications</h3>
                  {unreadCount > 0 && (
                    <button 
                      onClick={markAllAsRead}
                      className="text-sm text-blue-600 hover:text-blue-800"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-center text-gray-500">No new notifications</div>
                  ) : (
                    notifications.map((notification) => (
                      <div 
                        key={notification._id}
                        className={`p-3 border-b last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer ${
                          notification.status === 'unread' ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                        }`}
                        onClick={() => {
                          if (notification.status === 'unread') {
                            markAsRead(notification._id);
                          }
                          if (notification.action?.url) {
                            router.push(notification.action.url);
                            setShowNotifications(false);
                          }
                        }}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-sm">{notification.title}</h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                              {notification.message}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                              {new Date(notification.createdAt).toLocaleString()}
                            </p>
                          </div>
                          {notification.status === 'unread' && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full ml-2 mt-1 flex-shrink-0"></div>
                          )}
                        </div>
                        {notification.action && (
                          <div className="mt-2">
                            <span className="text-xs text-blue-600 hover:text-blue-800">
                              {notification.action.label} →
                            </span>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
          <button onClick={logout} className="rounded-lg border-2 border-red-200 px-3 py-2 sm:px-4 text-xs sm:text-sm font-medium text-red-600 hover:bg-red-50 hover:border-red-300 dark:border-red-700 dark:text-red-400 dark:hover:bg-red-900/20 transition-all duration-200">
            <span className="hidden sm:inline">Logout</span>
            <span className="sm:hidden">🚪</span>
          </button>
        </div>
      </div>

      {/* Mobile menu overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setIsMobileMenuOpen(false)}></div>
          <div className="fixed top-0 left-0 h-full w-80 max-w-[85vw] bg-white dark:bg-gray-800 shadow-xl transform transition-transform duration-300 ease-in-out overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200">📋 Admin Menu</h3>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              {/* Mobile search */}
              <form onSubmit={handleSearchSubmit} className="mb-6 lg:hidden">
                <div className="relative">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search applications..."
                    className="w-full pl-4 pr-10 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 transition-all"
                  />
                  <button type="submit" className="absolute inset-y-0 right-0 px-3 flex items-center text-gray-500 hover:text-blue-600">
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </button>
                </div>
              </form>
              
              <nav className="space-y-1 text-sm">
                <div className="pb-3 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Admin Menu</div>
                <Link href="/admin" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                  <span>📊</span>
                  <span>Dashboard (Overview)</span>
                </Link>

                <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Applications</div>
                <Link href="/admin/applications" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                  <span>📋</span>
                  <span>View All Applications</span>
                </Link>
                <Link href="/admin/review" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                  <span>⏳</span>
                  <span>Pending Approvals</span>
                </Link>
                <Link href="/admin/applications?status=approved" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                  <span>✅</span>
                  <span>Approved</span>
                </Link>
                <Link href="/admin/applications?status=rejected" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                  <span>❌</span>
                  <span>Rejected</span>
                </Link>

                <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-green-600 dark:text-green-400">Internship Fields</div>
                <Link href="/admin/fields" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                  <span>🏢</span>
                  <span>Add / Edit Fields</span>
                </Link>

                <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">Universities</div>
                <Link href="/admin/universities" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                  <span>🎓</span>
                  <span>Universities</span>
                </Link>

                <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">Students Management</div>
                <Link href="/admin/students" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                  <span>👥</span>
                  <span>Students</span>
                </Link>

                <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-pink-600 dark:text-pink-400">Communication</div>
                <Link href="/admin/messages" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                  <span>💬</span>
                  <span>Contact Messages</span>
                </Link>

                <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">Settings</div>
                <Link href="/admin/settings/system" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                  <span>⚙️</span>
                  <span>System Settings</span>
                </Link>
                <Link href="/admin/settings/profile" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                  <span>👤</span>
                  <span>Profile Settings</span>
                </Link>
              </nav>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden md:block rounded-xl border bg-gradient-to-b from-gray-50 to-white dark:from-gray-800 dark:to-gray-900 p-6 h-max sticky top-[80px] shadow-sm">
          <nav className="space-y-1 text-sm">
            <div className="pb-3 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Admin Menu</div>
            <SidebarLink href="/admin" label="Dashboard (Overview)" active icon="📊" />

            <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Applications</div>
            <SidebarLink href="/admin/applications" label="View All Applications" icon="📋" />
            <SidebarLink href="/admin/review" label="Pending Approvals" icon="⏳" />
            <SidebarLink href="/admin/applications?status=approved" label="Approved" icon="✅" />
            <SidebarLink href="/admin/applications?status=rejected" label="Rejected" icon="❌" />

            <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-green-600 dark:text-green-400">Internship Fields</div>
            <SidebarLink href="/admin/fields" label="Add / Edit Fields" icon="🏢" />

            <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">Universities</div>
            <SidebarLink href="/admin/universities" label="Universities" icon="🎓" />

            <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">Students Management</div>
            <SidebarLink href="/admin/students" label="Students" icon="👥" />

            <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-pink-600 dark:text-pink-400">Communication</div>
            <SidebarLink href="/admin/messages" label="Contact Messages" icon="💬" />

            <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">Settings</div>
            <SidebarLink href="/admin/settings/system" label="System Settings" icon="⚙️" />
            <SidebarLink href="/admin/settings/profile" label="Profile Settings" icon="👤" />
          </nav>
        </aside>

        {/* Main content */}
        <section className="space-y-6">
          <div className="rounded-xl border bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 p-6 shadow-sm">
            <h1 className="text-2xl font-bold mb-3 text-gray-800 dark:text-gray-200">Admin Overview</h1>
            <p className="text-gray-600 dark:text-gray-400">Manage internship applications, fields, and system settings.</p>
          </div>

          {error && <div className="rounded border border-red-600 bg-red-50 text-red-700 p-3 text-sm">{error}</div>}

          {loading && <div className="text-sm">Loading statistics...</div>}

          {!loading && stats && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="Total Applications" value={Object.values(stats.byStatus || {}).reduce((a: number, b: unknown) => a + (typeof b === 'number' ? b : 0), 0)} />
              <StatCard title="Pending Review" value={stats.pending || 0} color="yellow" />
              <StatCard title="Approved" value={stats.byStatus?.approved || 0} color="green" />
              <StatCard title="Rejected" value={stats.byStatus?.rejected || 0} color="red" />
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <QuickActions />
            <RecentActivity />
          </div>
        </section>
      </div>
    </main>
  );
}

function StatCard({ title, value, color = 'blue' }: { title: string; value: number; color?: string }) {
  const colorClasses = {
    blue: 'border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100 text-blue-900 dark:from-blue-900/20 dark:to-blue-800/20 dark:text-blue-100 hover:from-blue-200 hover:to-blue-300 hover:text-white hover:shadow-xl dark:hover:from-blue-600 dark:hover:to-blue-700 dark:hover:text-white',
    yellow: 'border-yellow-200 bg-gradient-to-br from-yellow-50 to-yellow-100 text-yellow-900 dark:from-yellow-900/20 dark:to-yellow-800/20 dark:text-yellow-100 hover:from-yellow-200 hover:to-yellow-300 hover:text-white hover:shadow-xl dark:hover:from-yellow-600 dark:hover:to-yellow-700 dark:hover:text-white',
    green: 'border-green-200 bg-gradient-to-br from-green-50 to-green-100 text-green-900 dark:from-green-900/20 dark:to-green-800/20 dark:text-green-100 hover:from-green-200 hover:to-green-300 hover:text-white hover:shadow-xl dark:hover:from-green-600 dark:hover:to-green-700 dark:hover:text-white',
    red: 'border-red-200 bg-gradient-to-br from-red-50 to-red-100 text-red-900 dark:from-red-900/20 dark:to-red-800/20 dark:text-red-100 hover:from-red-200 hover:to-red-300 hover:text-white hover:shadow-xl dark:hover:from-red-600 dark:hover:to-red-700 dark:hover:text-white'
  };

  const icons = {
    blue: '📊',
    yellow: '⏳',
    green: '✅',
    red: '❌'
  };

  return (
    <div className={`rounded-xl border-2 p-6 transition-all duration-300 hover:shadow-lg hover:scale-105 cursor-pointer ${(colorClasses as any)[color] || colorClasses.blue}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="text-3xl font-bold">{value}</div>
        <div className="text-2xl">{(icons as any)[color] || icons.blue}</div>
      </div>
      <div className="text-sm font-medium opacity-80">{title}</div>
    </div>
  );
}

function QuickActions() {
  return (
    <div className="rounded-xl border bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 p-6 shadow-sm">
      <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-200">Quick Actions</h2>
      <div className="space-y-3">
        <Link href="/admin/review" className="flex items-center gap-3 rounded-lg border-2 border-blue-200 px-4 py-3 text-sm font-medium text-blue-800 hover:bg-blue-100 hover:border-blue-400 hover:text-blue-900 dark:border-blue-700 dark:text-blue-200 dark:hover:bg-blue-900/30 dark:hover:text-blue-100 transition-all duration-200 group">
          <span className="text-lg group-hover:scale-110 transition-transform">⏳</span>
          Review Pending Applications
        </Link>
        <Link href="/admin/fields" className="flex items-center gap-3 rounded-lg border-2 border-green-200 px-4 py-3 text-sm font-medium text-green-800 hover:bg-green-100 hover:border-green-400 hover:text-green-900 dark:border-green-700 dark:text-green-200 dark:hover:bg-green-900/30 dark:hover:text-green-100 transition-all duration-200 group">
          <span className="text-lg group-hover:scale-110 transition-transform">🏢</span>
          Manage Internship Fields
        </Link>
        <Link href="/admin/applications" className="flex items-center gap-3 rounded-lg border-2 border-purple-200 px-4 py-3 text-sm font-medium text-purple-800 hover:bg-purple-100 hover:border-purple-400 hover:text-purple-900 dark:border-purple-700 dark:text-purple-200 dark:hover:bg-purple-900/30 dark:hover:text-purple-100 transition-all duration-200 group">
          <span className="text-lg group-hover:scale-110 transition-transform">📋</span>
          View All Applications
        </Link>
      </div>
    </div>
  );
}

function RecentActivity() {
  return (
    <div className="rounded-xl border bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 p-6 shadow-sm">
      <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-200">Recent Activity</h2>
      <div className="space-y-4 text-sm">
        <div className="flex items-center justify-between p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700">
          <div className="flex items-center gap-3">
            <span className="text-lg">✅</span>
            <span className="font-medium text-green-800 dark:text-green-200">Application approved</span>
          </div>
          <span className="text-green-600 dark:text-green-400 text-xs">2 hours ago</span>
        </div>
        <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700">
          <div className="flex items-center gap-3">
            <span className="text-lg">📝</span>
            <span className="font-medium text-blue-800 dark:text-blue-200">New application submitted</span>
          </div>
          <span className="text-blue-600 dark:text-blue-400 text-xs">4 hours ago</span>
        </div>
        <div className="flex items-center justify-between p-3 rounded-lg bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-700">
          <div className="flex items-center gap-3">
            <span className="text-lg">🏢</span>
            <span className="font-medium text-purple-800 dark:text-purple-200">New field created</span>
          </div>
          <span className="text-purple-600 dark:text-purple-400 text-xs">1 day ago</span>
        </div>
      </div>
    </div>
  );
}
