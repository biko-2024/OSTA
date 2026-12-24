"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '../../../lib/api';
import SidebarLink from '../../../components/SidebarLink';

interface Student {
  _id: string;
  name: string;
  email: string;
  active: boolean;
  createdAt: string;
  applicationCount: number;
  latestApplication?: {
    _id: string;
    status: string;
    university: string;
    createdAt: string;
  };
}

interface StudentStats {
  totalStudents: number;
  activeStudents: number;
  studentsWithApplications: number;
  recentRegistrations: number;
}

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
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

    fetchStudents();
    fetchStats();
  }, []);

  const fetchStudents = async () => {
    try {
      const response = await api.get(`/students?search=${encodeURIComponent(searchTerm)}`);
      setStudents(response.data.students);
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message || 'Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/students/stats/overview');
      setStats(response.data);
    } catch (e) {
      console.error('Failed to fetch stats:', e);
    }
  };

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (!loading) fetchStudents();
    }, 300);
    return () => clearTimeout(debounceTimer);
  }, [searchTerm]);

  const handleToggleStatus = async (studentId: string, currentStatus: boolean) => {
    try {
      await api.patch(`/students/${studentId}/status`, { active: !currentStatus });
      fetchStudents();
      fetchStats();
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message || 'Failed to update student status');
    }
  };

  const handleExportCSV = async () => {
    try {
      const response = await api.get('/students/export/csv', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'students.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message || 'Failed to export data');
    }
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
        <div className="font-bold text-lg text-gray-800 dark:text-gray-200">Students Management</div>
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
            <SidebarLink href="/admin/universities" label="Universities" icon="🎓" />
            <SidebarLink href="/admin/students" label="Students" active icon="👥" />

            <div className="pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">Settings</div>
            <SidebarLink href="/admin/settings/system" label="System Settings" icon="⚙️" />
            <SidebarLink href="/admin/settings/profile" label="Profile Settings" icon="👤" />
          </nav>
        </aside>

        {/* Main content */}
        <section className="space-y-6">
          {/* Stats Cards */}
          {stats && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 p-6 transition-all duration-300 hover:shadow-lg hover:scale-105">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-3xl font-bold text-blue-900 dark:text-blue-100">{stats.totalStudents}</div>
                  <div className="text-2xl">👥</div>
                </div>
                <div className="text-sm font-medium text-blue-800 dark:text-blue-200">Total Students</div>
              </div>
              <div className="rounded-xl border-2 border-green-200 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 p-6 transition-all duration-300 hover:shadow-lg hover:scale-105">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-3xl font-bold text-green-900 dark:text-green-100">{stats.activeStudents}</div>
                  <div className="text-2xl">✅</div>
                </div>
                <div className="text-sm font-medium text-green-800 dark:text-green-200">Active Students</div>
              </div>
              <div className="rounded-xl border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 p-6 transition-all duration-300 hover:shadow-lg hover:scale-105">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-3xl font-bold text-purple-900 dark:text-purple-100">{stats.studentsWithApplications}</div>
                  <div className="text-2xl">📝</div>
                </div>
                <div className="text-sm font-medium text-purple-800 dark:text-purple-200">With Applications</div>
              </div>
              <div className="rounded-xl border-2 border-orange-200 bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 p-6 transition-all duration-300 hover:shadow-lg hover:scale-105">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-3xl font-bold text-orange-900 dark:text-orange-100">{stats.recentRegistrations}</div>
                  <div className="text-2xl">🆕</div>
                </div>
                <div className="text-sm font-medium text-orange-800 dark:text-orange-200">Recent (30 days)</div>
              </div>
            </div>
          )}

          {/* Search and Export */}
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
                  placeholder="Search students..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                />
              </div>
              <button
                onClick={handleExportCSV}
                className="rounded-lg bg-green-600 text-white px-4 py-2 text-sm font-medium hover:bg-green-700 transition-colors shadow-md hover:shadow-lg"
              >
                Export CSV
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
                <p className="mt-2 text-sm text-gray-500">Loading students...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Student</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Applications</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Latest Application</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {students.map((student) => (
                      <tr key={student._id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="font-medium text-gray-900 dark:text-gray-100">{student.name}</div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">{student.email}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            student.active 
                              ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' 
                              : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                          }`}>
                            {student.active ? '✅ Active' : '❌ Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                          {student.applicationCount}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {student.latestApplication ? (
                            <div>
                              <div className="font-medium">{student.latestApplication.university}</div>
                              <div className="text-xs">{student.latestApplication.status}</div>
                            </div>
                          ) : (
                            'No applications'
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleToggleStatus(student._id, student.active)}
                              className={`${
                                student.active 
                                  ? 'text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300' 
                                  : 'text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300'
                              }`}
                            >
                              {student.active ? 'Deactivate' : 'Activate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {students.length === 0 && (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    No students found.
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
