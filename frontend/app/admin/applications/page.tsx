"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import api from "@/lib/api";

export default function AdminApplicationsPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-7xl px-4 py-8 text-sm text-gray-500">Loading applications...</main>}>
      <AdminApplicationsContent />
    </Suspense>
  );
}

function AdminApplicationsContent() {
  const searchParams = useSearchParams();
  const status = searchParams.get('status') || 'all';
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  const [apps, setApps] = useState<Array<any>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // simple admin guard
    try {
      const uStr = localStorage.getItem('user');
      if (!uStr) { window.location.href = '/login'; return; }
      const u = JSON.parse(uStr);
      if (!u || (u.role !== 'admin' && u.role !== 'osto')) window.location.href = '/';
    } catch {}
  }, []);

  const load = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const params: any = {};
      if (status && status !== 'all') {
        params.status = status;
      }
      if (debouncedSearchTerm) {
        params.search = debouncedSearchTerm;
      }
      const res = await api.get('/applications', { params });
      setApps(res.data?.applications || []);
      setError(null);
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message || 'Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => {
      clearTimeout(handler);
    };
  }, [searchTerm]);

  useEffect(() => {
    load();
  }, [debouncedSearchTerm, status]);

  const downloadApprovedStudents = async () => {
    if (!token) return;
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const res = await fetch(`${apiBase}/applications/approved/download`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Download failed');
      
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `approved_students_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      alert(e.message || 'Download failed');
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      {/* Back to Dashboard Button */}
      <div className="mb-6">
        <Link href="/admin" className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-gray-500 to-gray-600 text-white px-4 py-2 font-medium hover:from-gray-600 hover:to-gray-700 transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105">
          ← Back to Dashboard
        </Link>
      </div>

      {/* Header with Filter Tabs */}
      <div className="rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white p-4 sm:p-6 shadow-lg mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold mb-2">Applications Management</h1>
            <p className="text-blue-100 opacity-90 text-sm sm:text-base">View and manage all student applications by status.</p>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <button 
              onClick={downloadApprovedStudents}
              className="rounded-lg bg-green-600 text-white px-3 py-2 sm:px-4 text-xs sm:text-sm font-semibold hover:bg-green-700 transition-colors shadow-sm flex items-center gap-2"
              title="Download all approved students"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span className="hidden sm:inline">Download Approved</span>
              <span className="sm:hidden">Download</span>
            </button>
            <div className="text-2xl sm:text-4xl">📋</div>
          </div>
        </div>
        
        {/* Search and Filters */}
        <div className="flex flex-col gap-4 mt-4">
          {/* Search Input */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Search by ID, name, or university..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
            />
          </div>
          {/* Filter Tabs */}
          <nav className="flex gap-2 overflow-x-auto pb-2">
            <FilterLink label="All" href="/admin/applications" active={status === 'all'} />
            <FilterLink label="Pending" href="/admin/applications?status=submitted" active={status === 'submitted'} />
            <FilterLink label="Approved" href="/admin/applications?status=approved" active={status === 'approved'} />
            <FilterLink label="Rejected" href="/admin/applications?status=rejected" active={status === 'rejected'} />
          </nav>
        </div>
      </div>

      {loading && <div className="text-sm">Loading…</div>}
      {error && <div className="text-sm text-red-600">{error}</div>}

      {!loading && !error && (
        <>
          {/* Desktop Table View */}
          <div className="hidden lg:block rounded-xl border bg-white dark:bg-gray-800 shadow-sm overflow-hidden">
            <table className="min-w-full text-sm">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800">
                <tr>
                  <Th>👤 Student</Th>
                  <Th>🏛️ University</Th>
                  <Th>📊 Status</Th>
                  <Th>📅 Submitted</Th>
                  <Th>⚡ Action</Th>
                </tr>
              </thead>
              <tbody>
                {apps.map((a) => (
                  <tr key={a._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors duration-200">
                    <Td>
                      <div className="flex flex-col">
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                          {a.studentId?.name || 'Unknown Student'}
                        </span>
                        <p className="text-sm text-gray-500 font-mono">{a.studentId.studentId || 'N/A'}</p>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {a.studentId?.email || ''}
                        </span>
                      </div>
                    </Td>
                    <Td>
                      <div className="flex flex-col">
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                          {a.universityId?.name || 'Unknown University'}
                        </span>
                        {a.universityId?.code && (
                          <span className="inline-block mt-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 px-2 py-0.5 rounded text-xs font-mono">
                            {a.universityId.code}
                          </span>
                        )}
                      </div>
                    </Td>
                    <Td>
                      <StatusBadge status={a.status} />
                    </Td>
                    <Td className="text-gray-600 dark:text-gray-400">
                      {a.submittedAt ? new Date(a.submittedAt).toLocaleString() : (a.createdAt ? new Date(a.createdAt).toLocaleString() : '—')}
                    </Td>
                    <Td>
                      <Link href={`/admin/applications/${a._id}`} className="rounded-lg border-2 border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 hover:border-blue-300 dark:border-blue-700 dark:text-blue-300 dark:hover:bg-blue-900/20 transition-all duration-200">
                        🔗 Open
                      </Link>
                    </Td>
                  </tr>
                ))}
                {apps.length === 0 && (
                  <tr><Td colSpan={5} className="text-center text-gray-500 dark:text-gray-400 py-8">No applications found.</Td></tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="lg:hidden space-y-4">
            {apps.map((a) => (
              <div key={a._id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 shadow-sm">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">
                      {a.studentId?.name || 'Unknown Student'}
                    </h3>
                    <p className="text-sm text-gray-500 font-mono mb-1">{a.studentId?.studentId || 'N/A'}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{a.studentId?.email || ''}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
                
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-500">🏛️</span>
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {a.universityId?.name || 'Unknown University'}
                    </span>
                    {a.universityId?.code && (
                      <span className="bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 px-2 py-0.5 rounded text-xs font-mono">
                        {a.universityId.code}
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-500">📅</span>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {a.submittedAt ? new Date(a.submittedAt).toLocaleString() : (a.createdAt ? new Date(a.createdAt).toLocaleString() : '—')}
                    </span>
                  </div>
                </div>
                
                <Link 
                  href={`/admin/applications/${a._id}`} 
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                  🔗 Open Application
                </Link>
              </div>
            ))}
            
            {apps.length === 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-8 text-center">
                <div className="text-4xl mb-4">📋</div>
                <p className="text-gray-500 dark:text-gray-400">No applications found.</p>
              </div>
            )}
          </div>
        </>
      )}
    </main>
  );
}

function FilterLink({ label, href, active }: { label: string; href: string; active?: boolean }) {
  return (
    <Link 
      href={href} 
      className={`rounded-lg px-3 py-2 sm:px-4 text-sm font-medium transition-all duration-200 whitespace-nowrap ${
        active 
          ? 'bg-white text-blue-600 shadow-md' 
          : 'bg-white/20 text-white hover:bg-white/30 hover:shadow-sm'
      }`}
    >
      {label}
    </Link>
  );
}

function StatusBadge({ status }: { status: string }) {
  const getStatusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case 'submitted':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300';
      case 'approved':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300';
      case 'rejected':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300';
      case 'draft':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-300';
      default:
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'submitted': return '⏳';
      case 'approved': return '✅';
      case 'rejected': return '❌';
      case 'draft': return '📝';
      default: return '📊';
    }
  };

  return (
    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusStyle(status)}`}>
      <span className="mr-1">{getStatusIcon(status)}</span>
      {status}
    </span>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="text-left px-6 py-4 border-b border-gray-200 dark:border-gray-600 font-semibold text-gray-800 dark:text-gray-200">{children}</th>;
}
function Td({ children, colSpan, className }: { children: React.ReactNode; colSpan?: number; className?: string }) {
  return <td className={`px-6 py-4 border-b border-gray-100 dark:border-gray-700 ${className || ''}`} colSpan={colSpan}>{children}</td>;
}
