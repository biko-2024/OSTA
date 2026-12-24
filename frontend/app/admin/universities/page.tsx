"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '../../../lib/api';
import SidebarLink from '../../../components/SidebarLink';

interface University {
  _id: string;
  name: string;
  code: string;
  contactEmail?: string;
  contactPhone?: string;
  verified: boolean;
  createdAt: string;
}

interface UniversityStats {
  totalUniversities: number;
  verifiedUniversities: number;
  topUniversities: Array<{
    _id: string;
    name: string;
    code: string;
    verified: boolean;
    applicationCount: number;
  }>;
}

export default function AdminUniversitiesPage() {
  const [universities, setUniversities] = useState<University[]>([]);
  const [stats, setStats] = useState<UniversityStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUniversity, setEditingUniversity] = useState<University | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    contactEmail: '',
    contactPhone: '',
    verified: false
  });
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

    fetchUniversities();
    fetchStats();
  }, []);

  const fetchUniversities = async () => {
    try {
      const response = await api.get(`/universities?search=${encodeURIComponent(searchTerm)}`);
      setUniversities(response.data.universities);
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message || 'Failed to load universities');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/universities/stats');
      setStats(response.data);
    } catch (e) {
      console.error('Failed to fetch stats:', e);
    }
  };

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (!loading) fetchUniversities();
    }, 300);
    return () => clearTimeout(debounceTimer);
  }, [searchTerm]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    try {
      if (editingUniversity) {
        await api.put(`/universities/${editingUniversity._id}`, formData);
      } else {
        await api.post('/universities', formData);
      }
      
      setShowAddModal(false);
      setEditingUniversity(null);
      setFormData({ name: '', code: '', contactEmail: '', contactPhone: '', verified: false });
      fetchUniversities();
      fetchStats();
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message || 'Failed to save university');
    }
  };

  const handleEdit = (university: University) => {
    setEditingUniversity(university);
    setFormData({
      name: university.name,
      code: university.code,
      contactEmail: university.contactEmail || '',
      contactPhone: university.contactPhone || '',
      verified: university.verified
    });
    setShowAddModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this university? This action cannot be undone.')) {
      return;
    }
    
    try {
      await api.delete(`/universities/${id}`);
      fetchUniversities();
      fetchStats();
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message || 'Failed to delete university');
    }
  };

  const resetForm = () => {
    setFormData({ name: '', code: '', contactEmail: '', contactPhone: '', verified: false });
    setEditingUniversity(null);
    setShowAddModal(false);
    setError(null);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      {/* Top bar */}
      <div className="rounded-xl border bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 px-6 py-4 mb-6 flex items-center justify-between shadow-sm">
        <div className="font-bold text-lg text-gray-800 dark:text-gray-200">Universities Management</div>
        <div className="flex items-center gap-3">
          <button className="relative rounded-full border-2 border-blue-200 p-2 hover:bg-blue-50 hover:border-blue-300 dark:border-blue-700 dark:hover:bg-blue-900/20 transition-all duration-200" aria-label="Notifications">
            🔔
          </button>
          <button onClick={logout} className="rounded-lg border-2 border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 hover:border-red-300 dark:border-red-700 dark:text-red-400 dark:hover:bg-red-900/20 transition-all duration-200">
            Logout
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6">
        {/* Sidebar */}
        <aside className="rounded-xl border bg-gradient-to-b from-gray-50 to-white dark:from-gray-800 dark:to-gray-900 p-6 h-max sticky top-[80px] shadow-sm">
          <nav className="space-y-1 text-sm">
            <div className="pb-3 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Admin Menu</div>
            <SidebarLink href="/admin" label="Dashboard (Overview)" icon="📊" />

            <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Applications</div>
            <SidebarLink href="/admin/applications" label="View All Applications" icon="📋" />
            <SidebarLink href="/admin/review" label="Pending Approvals" icon="⏳" />

            <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-green-600 dark:text-green-400">Internship Fields</div>
            <SidebarLink href="/admin/fields" label="Add / Edit Fields" icon="🏢" />

            <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">Universities</div>
            <SidebarLink href="/admin/universities" label="Universities" active icon="🎓" />
            <SidebarLink href="/admin/students" label="Students" icon="👥" />

            <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">Settings</div>
            <SidebarLink href="/admin/settings/system" label="System Settings" icon="⚙️" />
            <SidebarLink href="/admin/settings/profile" label="Profile Settings" icon="👤" />
          </nav>
        </aside>

        {/* Main content */}
        <section className="space-y-6">
          {/* Stats Cards */}
          {stats && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 p-6 transition-all duration-300 hover:shadow-lg hover:scale-105">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-3xl font-bold text-blue-900 dark:text-blue-100">{stats.totalUniversities}</div>
                  <div className="text-2xl">🎓</div>
                </div>
                <div className="text-sm font-medium text-blue-800 dark:text-blue-200">Total Universities</div>
              </div>
              <div className="rounded-xl border-2 border-green-200 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 p-6 transition-all duration-300 hover:shadow-lg hover:scale-105">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-3xl font-bold text-green-900 dark:text-green-100">{stats.verifiedUniversities}</div>
                  <div className="text-2xl">✅</div>
                </div>
                <div className="text-sm font-medium text-green-800 dark:text-green-200">Verified Universities</div>
              </div>
            </div>
          )}

          {/* Search and Add */}
          <div className="rounded-xl border bg-white dark:bg-gray-800 p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-6">
              <div className="relative flex-grow max-w-md">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Search universities..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                />
              </div>
              <button
                onClick={() => setShowAddModal(true)}
                className="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700 transition-colors shadow-md hover:shadow-lg"
              >
                Add University
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-red-300 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 p-3 text-sm">
                {error}
              </div>
            )}

            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-2 text-sm text-gray-500">Loading universities...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">University</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Code</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Contact</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {universities.map((university) => (
                      <tr key={university._id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="font-medium text-gray-900 dark:text-gray-100">{university.name}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                            {university.code}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          <div>{university.contactEmail || '-'}</div>
                          <div>{university.contactPhone || '-'}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            university.verified 
                              ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' 
                              : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                          }`}>
                            {university.verified ? '✅ Verified' : '⏳ Pending'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleEdit(university)}
                              className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(university._id)}
                              className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {universities.length === 0 && (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    No universities found.
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">
              {editingUniversity ? 'Edit University' : 'Add New University'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  University Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  placeholder="Enter university name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  University Code *
                </label>
                <input
                  type="text"
                  required
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  placeholder="e.g., AAU, BDU"
                  maxLength={10}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Contact Email
                </label>
                <input
                  type="email"
                  value={formData.contactEmail}
                  onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  placeholder="contact@university.edu.et"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Contact Phone
                </label>
                <input
                  type="tel"
                  value={formData.contactPhone}
                  onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  placeholder="+251-11-xxx-xxxx"
                />
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="verified"
                  checked={formData.verified}
                  onChange={(e) => setFormData({ ...formData, verified: e.target.checked })}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="verified" className="ml-2 block text-sm text-gray-900 dark:text-gray-100">
                  Verified University
                </label>
              </div>
              <div className="flex items-center justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {editingUniversity ? 'Update' : 'Add'} University
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
