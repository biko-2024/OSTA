"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Application = {
  _id: string;
  title?: string;
  status: "draft"|"submitted"|"under_review"|"approved"|"rejected"|"requested_more_docs"|"in_progress"|"completed";
  submittedAt?: string;
  reviewedAt?: string;
  createdAt?: string;
  pdfRecords?: { issuedAt?: string; hash?: string; signature?: string }[];
};

type DocumentItem = { _id: string; filename: string; mimeType?: string; size?: number };

type User = { id: string; name: string; email: string; role: string };

type NotificationItem = {
  _id: string;
  type: string;
  title: string;
  message: string;
  status: "unread"|"read"|"archived";
  action?: { label?: string; url?: string };
  createdAt: string;
};

type Section = "overview" | "application" | "letters" | "choose" | "notifications" | "settings";

export default function StudentDashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [apps, setApps] = useState<Application[] | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [notifCount, setNotifCount] = useState<number>(0);
  const [section, setSection] = useState<Section>("overview");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  const apiBase = useMemo(() => process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000", []);

  useEffect(() => {
    try {
      const u = localStorage.getItem("user");
      if (u) setUser(JSON.parse(u));
    } catch {}
  }, []);

  const token = useMemo(() => (typeof window !== 'undefined' ? localStorage.getItem('token') : null), []);
  // Simple client-side guard: require student role
  useEffect(() => {
    if (!token) { window.location.href = '/login'; return; }
    try {
      const uStr = localStorage.getItem('user');
      if (uStr) {
        const u = JSON.parse(uStr);
        if (u && u.role && u.role !== 'student') {
          // Only redirect verified admin/osto roles to admin dashboard
          if (u.role === 'admin' || u.role === 'osto') {
            window.location.href = '/admin/review';
          } else {
            // Unknown role or corrupted data, logout and redirect to login
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
          }
        }
      }
    } catch {}
  }, [token]);

  useEffect(() => {
    const fetchApps = async () => {
      if (!token) { setLoading(false); setError("Not authenticated. Please login."); return; }
      try {
        setLoading(true);
        const res = await fetch(`${apiBase}/applications`, { headers: { Authorization: `Bearer ${token}` } });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load applications");
        setApps(json.applications || []);
        setError(null);
      } catch (e: any) {
        setError(e.message || "Failed to load applications");
      } finally {
        setLoading(false);
      }
    };
    fetchApps();
  }, [apiBase, token]);

  // notifications summary count
  useEffect(() => {
    const fetchUnread = async () => {
      if (!token) return;
      try {
        const res = await fetch(`${apiBase}/notifications?status=unread&limit=3`, { headers: { Authorization: `Bearer ${token}` } });
        const json = await res.json();
        if (res.ok) setNotifCount(json.unreadCount || 0);
      } catch {}
    };
    fetchUnread();
  }, [apiBase, token]);

  const latest = apps && apps[0];
  const isApproved = latest?.status === "approved";

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/";
  };

  const handleDownloadLetterCommon = async (appId?: string) => {
    if (!appId || !token) return;
    try {
      const res = await fetch(`${apiBase}/applications/${appId}/letter`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Failed to download letter');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `approval-${appId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      alert(e.message || 'Download failed');
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-blue-900/20 dark:to-indigo-900/30">
      <div className="mx-auto max-w-7xl px-4 py-6">
        {/* Top bar */}
        <div className="rounded-3xl border border-white/20 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 backdrop-blur-sm px-4 sm:px-6 py-5 mb-8 flex items-center justify-between shadow-2xl">
          <div className="flex items-center gap-4">
            {/* Mobile menu button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden rounded-xl bg-white/20 backdrop-blur-sm border border-white/30 p-3 hover:bg-white/30 transition-all duration-200 shadow-lg"
              aria-label="Toggle menu"
            >
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-2xl shadow-lg">
              🎓
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold text-white drop-shadow-sm">Student Dashboard</div>
              <div className="text-sm text-white/80 hidden sm:block">{user?.name ? `Welcome back, ${user.name}!` : "Welcome to your dashboard"}</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              className="relative rounded-xl bg-white/20 backdrop-blur-sm border border-white/30 p-3 hover:bg-white/30 transition-all duration-200 shadow-lg hover:shadow-xl" 
              aria-label="Notifications" 
              onClick={() => setSection("notifications")}
            >
              <span className="text-xl text-white">🔔</span>
              {notifCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs rounded-full px-2 py-1 font-bold shadow-lg animate-pulse">{notifCount}</span>
              )}
            </button>
            <button 
              onClick={handleLogout} 
              className="rounded-xl bg-white/20 backdrop-blur-sm border border-white/30 text-white px-4 py-2 text-sm font-semibold hover:bg-white/30 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              <span className="hidden sm:inline">🚪 Logout</span>
              <span className="sm:hidden">🚪</span>
            </button>
          </div>
      </div>

      {/* Mobile menu overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setIsMobileMenuOpen(false)}></div>
          <div className="fixed top-0 left-0 h-full w-80 max-w-[85vw] bg-white dark:bg-gray-800 shadow-xl transform transition-transform duration-300 ease-in-out">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200">📋 Navigation</h3>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="h-1 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full mb-6"></div>
              <nav className="space-y-2">
                <SidebarButton 
                  label="🏠 Dashboard (Home)" 
                  active={section==='overview'} 
                  onClick={() => { setSection('overview'); setIsMobileMenuOpen(false); }} 
                />
                <SidebarButton 
                  label="📄 My Application" 
                  active={section==='application'} 
                  onClick={() => { setSection('application'); setIsMobileMenuOpen(false); }} 
                />
                <SidebarButton 
                  label="📥 Approval Letter" 
                  active={section==='letters'} 
                  onClick={() => { setSection('letters'); setIsMobileMenuOpen(false); }} 
                  disabled={!isApproved} 
                />
                <SidebarButton 
                  label="🎯 Choose Internship Field" 
                  active={section==='choose'} 
                  onClick={() => { setSection('choose'); setIsMobileMenuOpen(false); }} 
                  disabled={!isApproved} 
                />
                <SidebarButton 
                  label="🔔 Notifications" 
                  active={section==='notifications'} 
                  onClick={() => { setSection('notifications'); setIsMobileMenuOpen(false); }} 
                />
                <SidebarButton 
                  label="⚙️ Settings" 
                  active={section==='settings'} 
                  onClick={() => { setSection('settings'); setIsMobileMenuOpen(false); }} 
                />
              </nav>
            </div>
          </div>
        </div>
      )}

        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-8">
          {/* Desktop Sidebar */}
          <aside className="hidden md:block rounded-3xl border border-white/20 bg-white/70 dark:bg-gray-800/70 backdrop-blur-xl p-6 h-max sticky top-[80px] shadow-2xl">
            <div className="mb-6">
              <h3 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-3">📋 Navigation</h3>
              <div className="h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-full shadow-sm"></div>
            </div>
          <nav className="space-y-2 text-sm">
            <SidebarButton label="🏠 Dashboard (Home)" active={section==='overview'} onClick={() => setSection('overview')} />
            <SidebarButton label="📄 My Application" active={section==='application'} onClick={() => setSection('application')} />
            <SidebarButton label="📥 Approval Letter" active={section==='letters'} onClick={() => setSection('letters')} disabled={!isApproved} />
            <SidebarButton label="🎯 Choose Internship Field" active={section==='choose'} onClick={() => setSection('choose')} disabled={!isApproved} />
            <SidebarButton label="🔔 Notifications" active={section==='notifications'} onClick={() => setSection('notifications')} />
            <SidebarButton label="⚙️ Settings" active={section==='settings'} onClick={() => setSection('settings')} />
          </nav>
        </aside>

          {/* Main content area */}
          <section className="space-y-8">
          {section === 'overview' && <OverviewSection latest={latest || undefined} loading={loading} error={error} isApproved={isApproved} onDownload={() => handleDownloadLetterCommon(latest?._id)} />}
          {section === 'application' && <MyApplicationSection latest={latest || undefined} apiBase={apiBase} token={token} />}
          {section === 'letters' && <LettersSection latest={latest || undefined} apiBase={apiBase} token={token} />}
          {section === 'choose' && <ChooseFieldSection isApproved={isApproved} applicationId={latest?._id} />}
          {section === 'notifications' && <NotificationsSection apiBase={apiBase} token={token} />}
          {section === 'settings' && <SettingsSection user={user} />}
          </section>
        </div>
      </div>
    </main>
  );
}

function SidebarButton({ label, active, onClick, disabled }: { label: string; active?: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-full text-left rounded-2xl px-5 py-4 font-semibold transition-all duration-300 transform ${
        active 
          ? 'bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 text-white shadow-xl scale-105 border border-white/20' 
          : disabled
          ? 'bg-gray-100/50 dark:bg-gray-700/50 text-gray-400 dark:text-gray-500 cursor-not-allowed backdrop-blur-sm'
          : 'bg-white/50 dark:bg-gray-700/30 text-gray-700 dark:text-gray-300 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 dark:hover:from-blue-900/20 dark:hover:to-purple-900/20 hover:text-blue-600 dark:hover:text-blue-400 shadow-lg hover:shadow-xl hover:scale-102 border border-white/30 dark:border-gray-600/30 backdrop-blur-sm'
      }`}
    >
      {label}
    </button>
  );
}

function OverviewSection({ latest, loading, error, isApproved, onDownload }: { latest?: Application; loading: boolean; error: string | null; isApproved: boolean; onDownload: () => void; }) {
  return (
    <>
      <div className="rounded-3xl border border-white/20 bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-pink-500/10 backdrop-blur-xl p-8 shadow-2xl">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-3xl shadow-xl">🚀</div>
          <div>
            <div className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">{latest ? "Track Your Journey" : "Start Your Journey"}</div>
            <p className="text-gray-600 dark:text-gray-300 mt-1">{latest ? "Monitor your internship application progress" : "Begin your internship application today"}</p>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-white/20 bg-white/60 dark:bg-gray-800/60 backdrop-blur-xl p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-2xl shadow-lg">📊</div>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 dark:from-gray-200 dark:to-gray-400 bg-clip-text text-transparent">Application Status</h2>
          </div>
          {isApproved && (
            <button onClick={onDownload} className="rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-6 py-3 font-semibold shadow-xl hover:shadow-2xl hover:from-emerald-600 hover:to-teal-600 transition-all duration-300 transform hover:scale-105">
              📥 Download Letter
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <StatusPill label="Pending Review" active={latest?.status === "submitted" || latest?.status === "under_review"} icon="🟡" />
          <StatusPill label="Approved" active={latest?.status === "approved"} icon="✅" />
          <StatusPill label="Rejected" active={latest?.status === "rejected"} icon="❌" />
        </div>
        {latest && (
          <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-700">
            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-700">
              <div className="text-sm text-blue-800 dark:text-blue-200">Current status: <span className="font-bold capitalize">{latest.status.replace('_', ' ')}</span></div>
            </div>
          </div>
        )}
        {!latest && !loading && (
          <div className="mt-4 p-4 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl border-2 border-green-200 dark:border-green-700 text-center">
            <div className="text-2xl mb-2">🎯</div>
            <div className="text-sm text-green-800 dark:text-green-200">Ready to start? <Link href="/apply" className="font-semibold underline hover:text-green-600">Apply now</Link></div>
          </div>
        )}
        {loading && <div className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">⏳ Loading...</div>}
        {error && <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-700 text-sm text-red-600 dark:text-red-400">{error}</div>}
      </div>

      <div className="rounded-3xl border border-white/20 bg-white/60 dark:bg-gray-800/60 backdrop-blur-xl p-8 shadow-2xl">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center text-2xl shadow-lg">⚡</div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 dark:from-gray-200 dark:to-gray-400 bg-clip-text text-transparent">Quick Actions</h2>
        </div>
        <div className="flex flex-wrap gap-4">
          <Link href="/apply" className="rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-3 font-semibold hover:from-blue-600 hover:to-indigo-700 transition-all duration-300 shadow-xl hover:shadow-2xl transform hover:scale-105">
            📝 Apply Now
          </Link>
          {isApproved && (
            <button onClick={onDownload} className="rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-6 py-3 font-semibold hover:from-emerald-600 hover:to-teal-600 transition-all duration-300 shadow-xl hover:shadow-2xl transform hover:scale-105">
              📥 Download Letter
            </button>
          )}
        </div>
      </div>

      <RecentNotifications />
    </>
  );
}

function MyApplicationSection({ latest, apiBase, token }: { latest?: Application; apiBase: string; token: string | null; }) {
  const [docs, setDocs] = useState<DocumentItem[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadDocs = async () => {
      if (!latest?._id || !token) return;
      try {
        setLoading(true);
        const res = await fetch(`${apiBase}/applications/${latest._id}/documents`, { headers: { Authorization: `Bearer ${token}` } });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load documents');
        setDocs(json.documents || []);
      } catch (e: any) {
        // ignore silently
      } finally {
        setLoading(false);
      }
    };
    loadDocs();
  }, [latest?._id, apiBase, token]);

  const downloadDoc = async (docId: string, filename: string) => {
    if (!token) return;
    try {
      const res = await fetch(`${apiBase}/applications/documents/${docId}/download`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'document';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      alert(e.message || 'Download failed');
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">My Application</h2>
      {!latest && <div className="text-sm">No application found. <Link href="/apply" className="underline">Apply now</Link>.</div>}
      {latest && (
        <>
          <div className="rounded border p-3 text-sm">
            <div className="font-semibold mb-2">Summary</div>
            <ul className="space-y-1">
              <li>Application ID: {latest._id}</li>
              <li>Status: {latest.status}</li>
              <li>Submitted: {latest.submittedAt ? new Date(latest.submittedAt).toLocaleString() : '—'}</li>
              <li>Reviewed: {latest.reviewedAt ? new Date(latest.reviewedAt).toLocaleString() : '—'}</li>
            </ul>
          </div>
          <div className="rounded border p-3 text-sm">
            <div className="font-semibold mb-2">Uploaded Documents</div>
            {loading && <div>Loading documents…</div>}
            {!loading && (!docs || docs.length === 0) && <div>No documents uploaded.</div>}
            {!loading && docs && docs.length > 0 && (
              <ul className="space-y-2">
                {docs.map((d) => (
                  <li key={d._id} className="flex items-center justify-between gap-2 rounded-xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-50 to-green-50 px-4 py-3 dark:from-emerald-900/20 dark:to-green-900/20 dark:border-emerald-600 shadow-sm">
                    <div className="truncate">
                      <span className="font-medium">{d.filename}</span>
                      <span className="ml-2 text-black/50 dark:text-white/50">{d.mimeType || ''}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => downloadDoc(d._id, d.filename)} className="rounded border px-2 py-1 hover:bg-black/[.05] dark:hover:bg-white/[.06]">Download</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function LettersSection({ latest, apiBase, token }: { latest?: Application; apiBase: string; token: string | null; }) {
  if (!latest) return <div className="text-sm">No application found.</div>;
  const [downloading, setDownloading] = useState(false);

  const handleDownloadLetter = async () => {
    if (!latest?._id || !token) return;
    try {
      setDownloading(true);
      const res = await fetch(`${apiBase}/applications/${latest._id}/letter`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Failed to download letter');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `approval-${latest._id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      alert(e.message || 'Download failed');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Approval Letters</h2>
      {latest.status !== 'approved' && (
        <div className="text-sm">Pending approval. Letters will be available once approved.</div>
      )}
      {latest.status === 'approved' && (
        <div className="rounded border p-3 text-sm space-y-3">
          <div className="flex items-center justify-between">
            <div>Latest approval letter</div>
            <button onClick={handleDownloadLetter} disabled={downloading} className="rounded-md bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-3 py-1.5 text-sm shadow hover:opacity-90">{downloading ? 'Preparing…' : 'Download'}</button>
          </div>
          <div className="text-xs text-black/60 dark:text-white/60">Previous letters (if any) are listed below:</div>
          <ul className="list-disc ml-5 text-xs">
            {(latest.pdfRecords || []).slice().reverse().map((r, idx) => (
              <li key={idx}>Issued: {r.issuedAt ? new Date(r.issuedAt).toLocaleString() : '—'} | Hash: {r.hash?.slice(0,8)}…</li>
            ))}
            {(!latest.pdfRecords || latest.pdfRecords.length === 0) && <li>No previous records.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

function ChooseFieldSection({ isApproved, applicationId }: { isApproved: boolean; applicationId?: string }) {
  const apiBase = useMemo(() => process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000', []);
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const [fields, setFields] = useState<Array<{ _id: string; name: string; description?: string; quota?: number; assignedCount?: number; startDate?: string }>>([]);
  const [fieldId, setFieldId] = useState<string>("");
  const [selectedField, setSelectedField] = useState<any>(null);
  const [currentSelection, setCurrentSelection] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadFields = async () => {
      if (!token) return;
      try {
        const res = await fetch(`${apiBase}/fields`, { headers: { Authorization: `Bearer ${token}` } });
        const json = await res.json();
        if (res.ok) setFields(json.fields || []);
      } catch {}
    };
    
    const loadCurrentSelection = async () => {
      if (!token || !applicationId) return;
      try {
        const res = await fetch(`${apiBase}/applications/${applicationId}`, { headers: { Authorization: `Bearer ${token}` } });
        const json = await res.json();
        if (res.ok && json.application?.selectedField) {
          setCurrentSelection(json.application.selectedField);
          setFieldId(json.application.selectedField._id);
        }
      } catch {}
    };
    
    loadFields();
    loadCurrentSelection();
  }, [apiBase, token, applicationId]);

  if (!isApproved) {
    return (
      <div className="bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-800 dark:to-gray-700 rounded-2xl p-8 text-center border border-gray-200 dark:border-gray-600">
        <div className="text-4xl mb-4">🔒</div>
        <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-2">Field Selection Locked</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">This feature will be available after your application is approved.</p>
      </div>
    );
  }

  const submit = async () => {
    if (!fieldId) {
      setError('Please select a field first');
      return;
    }
    if (!applicationId) {
      setError('No application found');
      return;
    }
    
    setError(null);
    setSuccess(null);
    
    try {
      setLoading(true);
      const body = { applicationId, fieldId };
      const res = await fetch(`${apiBase}/fields/choose`, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, 
        body: JSON.stringify(body) 
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to choose field');
      
      setSuccess(currentSelection ? 'Field selection updated successfully!' : 'Field selection submitted successfully!');
      setIsEditing(false);
      
      // Reload current selection
      const updatedRes = await fetch(`${apiBase}/applications/${applicationId}`, { headers: { Authorization: `Bearer ${token}` } });
      const updatedJson = await updatedRes.json();
      if (updatedRes.ok && updatedJson.application?.selectedField) {
        setCurrentSelection(updatedJson.application.selectedField);
      }
    } catch (e: any) {
      setError(e.message || 'Failed to choose field');
    } finally { 
      setLoading(false); 
    }
  };

  const selectedFieldData = fields.find(f => f._id === fieldId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            🎯 Choose Internship Field
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Select your preferred internship specialization
          </p>
        </div>
        {currentSelection && !isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-100 hover:bg-blue-200 dark:bg-blue-900 dark:hover:bg-blue-800 text-blue-700 dark:text-blue-300 rounded-lg transition-colors text-sm font-medium"
          >
            ✏️ Edit Selection
          </button>
        )}
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 flex items-center gap-3">
          <div className="text-green-500 text-xl">✅</div>
          <p className="text-green-700 dark:text-green-300 text-sm font-medium">{success}</p>
        </div>
      )}
      
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex items-center gap-3">
          <div className="text-red-500 text-xl">❌</div>
          <p className="text-red-700 dark:text-red-300 text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Current Selection Display */}
      {currentSelection && !isEditing && (
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-2 border-green-200 dark:border-green-800 rounded-2xl p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center text-white text-xl font-bold">
                ✓
              </div>
              <div>
                <h3 className="text-lg font-semibold text-green-800 dark:text-green-200">Selected Field</h3>
                <p className="text-sm text-green-600 dark:text-green-400">Your current internship field</p>
              </div>
            </div>
          </div>
          
          <div className="space-y-3">
            <h4 className="text-xl font-bold text-gray-800 dark:text-gray-200">{currentSelection.name}</h4>
            {currentSelection.description && (
              <p className="text-gray-600 dark:text-gray-400">{currentSelection.description}</p>
            )}
            <div className="flex flex-wrap gap-4 text-sm">
              {currentSelection.startDate && (
                <div className="flex items-center gap-2 text-green-700 dark:text-green-300">
                  <span>📅</span>
                  <span>Start: {new Date(currentSelection.startDate).toLocaleDateString()}</span>
                </div>
              )}
              {typeof currentSelection.quota === 'number' && (
                <div className="flex items-center gap-2 text-green-700 dark:text-green-300">
                  <span>👥</span>
                  <span>Capacity: {currentSelection.assignedCount || 0}/{currentSelection.quota}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Field Selection Interface */}
      {(!currentSelection || isEditing) && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 shadow-lg">
          <div className="space-y-6">
            {/* Field Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {fields.map(field => {
                const remaining = typeof field.quota === 'number' && typeof field.assignedCount === 'number' 
                  ? Math.max(0, field.quota - field.assignedCount) : undefined;
                const isSelected = fieldId === field._id;
                const isFull = remaining === 0;
                
                return (
                  <div
                    key={field._id}
                    onClick={() => !isFull && setFieldId(field._id)}
                    className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                      isSelected 
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 shadow-lg transform scale-105' 
                        : isFull
                        ? 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 opacity-50 cursor-not-allowed'
                        : 'border-gray-200 dark:border-gray-700 hover:border-blue-300 hover:shadow-md hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    {isFull && (
                      <div className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full font-medium">
                        FULL
                      </div>
                    )}
                    
                    <div className="space-y-3">
                      <h3 className={`font-semibold ${isSelected ? 'text-blue-700 dark:text-blue-300' : 'text-gray-800 dark:text-gray-200'}`}>
                        {field.name}
                      </h3>
                      
                      {field.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-3">
                          {field.description}
                        </p>
                      )}
                      
                      <div className="flex flex-wrap gap-2 text-xs">
                        {field.startDate && (
                          <span className="bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-1 rounded-full">
                            📅 {new Date(field.startDate).toLocaleDateString()}
                          </span>
                        )}
                        {remaining !== undefined && (
                          <span className={`px-2 py-1 rounded-full ${
                            remaining > 0 
                              ? 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300' 
                              : 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300'
                          }`}>
                            👥 {remaining}/{field.quota} left
                          </span>
                        )}
                      </div>
                    </div>
                    
                    {isSelected && (
                      <div className="absolute -top-2 -right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                        <span className="text-white text-sm">✓</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Selected Field Details */}
            {selectedFieldData && (
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">Selected: {selectedFieldData.name}</h4>
                {selectedFieldData.description && (
                  <p className="text-sm text-blue-700 dark:text-blue-300 mb-3">{selectedFieldData.description}</p>
                )}
                <div className="flex flex-wrap gap-4 text-sm text-blue-600 dark:text-blue-400">
                  {selectedFieldData.startDate && (
                    <span>📅 Start Date: {new Date(selectedFieldData.startDate).toLocaleDateString()}</span>
                  )}
                  {typeof selectedFieldData.quota === 'number' && (
                    <span>👥 Available Spots: {Math.max(0, selectedFieldData.quota - (selectedFieldData.assignedCount || 0))}</span>
                  )}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {currentSelection ? 'Changes require admin approval' : 'Select a field to proceed'}
              </p>
              
              <div className="flex items-center gap-3">
                {isEditing && (
                  <button
                    onClick={() => {
                      setIsEditing(false);
                      setFieldId(currentSelection?._id || '');
                      setError(null);
                    }}
                    className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors text-sm font-medium"
                  >
                    Cancel
                  </button>
                )}
                
                <button
                  onClick={submit}
                  disabled={loading || !fieldId}
                  className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500 text-white rounded-lg transition-all duration-200 text-sm font-semibold shadow-md hover:shadow-lg disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Submitting...
                    </>
                  ) : (
                    <>
                      {currentSelection ? '🔄 Update Selection' : '🎯 Submit Selection'}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function NotificationsSection({ apiBase, token }: { apiBase: string; token: string | null; }) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await fetch(`${apiBase}/notifications?status=all&limit=20`, { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load notifications');
      setItems(json.notifications || []);
    } catch (e: any) {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const markRead = async (id: string) => {
    if (!token) return;
    try {
      const res = await fetch(`${apiBase}/notifications/${id}/read`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setItems(prev => prev.map(n => n._id === id ? { ...n, status: 'read' } : n));
    } catch {}
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-2xl shadow-lg">🔔</div>
        <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Notifications</h2>
      </div>
      {loading && <div className="text-center py-8"><div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div></div>}
      {!loading && items.length === 0 && (
        <div className="text-center py-12 bg-white/60 dark:bg-gray-800/60 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
          <div className="text-4xl mb-4">📭</div>
          <p className="text-gray-500 dark:text-gray-400">No notifications yet.</p>
        </div>
      )}
      {!loading && items.length > 0 && (
        <div className="space-y-4">
          {items.map(n => (
            <div key={n._id} className={`rounded-3xl border px-6 py-5 hover:shadow-xl transition-all duration-300 transform hover:scale-102 ${
              n.status === 'unread' 
                ? 'border-blue-300 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 dark:border-blue-600 shadow-lg' 
                : 'bg-white/60 dark:bg-gray-700/50 border-white/20 dark:border-gray-600 shadow-lg backdrop-blur-xl'
            }`}>
              <div className="flex items-start justify-between mb-3">
                <div className="font-semibold text-lg">{n.title}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400 bg-white/50 dark:bg-gray-800/50 px-2 py-1 rounded-full">
                  {new Date(n.createdAt).toLocaleString()}
                </div>
              </div>
              <div className="text-gray-700 dark:text-gray-300 mb-4">{n.message}</div>
              <div className="flex items-center gap-3">
                {n.action?.url && (
                  <Link href={n.action.url} className="inline-flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors">
                    {n.action.label || 'Open'} →
                  </Link>
                )}
                {n.status !== 'read' && (
                  <button 
                    onClick={() => markRead(n._id)} 
                    className="inline-flex items-center gap-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-xl text-sm font-medium transition-colors"
                  >
                    ✓ Mark as read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SettingsSection({ user }: { user: User | null }) {
  const [name, setName] = useState(user?.name || '');
  const [email] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [lang, setLang] = useState<string>(typeof window !== 'undefined' ? (localStorage.getItem('lang') || 'en') : 'en');
  
  // Password change states
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const apiBase = useMemo(() => process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000', []);
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  useEffect(() => { setName(user?.name || ''); }, [user?.name]);

  const save = () => {
    localStorage.setItem('lang', lang);
    alert('Preferences saved (profile updates require backend endpoint).');
  };

  const handlePasswordChange = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('All password fields are required');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long');
      return;
    }

    if (!token) {
      setPasswordError('Authentication required. Please login again.');
      return;
    }

    setPasswordError(null);
    setPasswordSuccess(null);
    setPasswordLoading(true);

    try {
      const res = await fetch(`${apiBase}/auth/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          currentPassword,
          newPassword
        })
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || 'Failed to change password');
      }

      setPasswordSuccess('Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordForm(false);
      
      // Auto-hide success message after 3 seconds
      setTimeout(() => setPasswordSuccess(null), 3000);
    } catch (e: any) {
      setPasswordError(e.message || 'Failed to change password');
    } finally {
      setPasswordLoading(false);
    }
  };

  const resetPasswordForm = () => {
    setShowPasswordForm(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError(null);
    setPasswordSuccess(null);
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gray-500 to-gray-700 flex items-center justify-center text-2xl shadow-lg">⚙️</div>
        <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Settings</h2>
      </div>
      
      <div className="rounded-3xl border border-white/20 bg-white/60 dark:bg-gray-800/60 backdrop-blur-xl p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-lg shadow-md">👤</div>
          <h3 className="text-xl font-bold text-gray-800 dark:text-gray-200">Profile</h3>
        </div>
        <div className="space-y-6">
          <label className="block">
            <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Full Name</div>
            <input 
              value={name} 
              onChange={e=>setName(e.target.value)} 
              className="w-full rounded-2xl border border-gray-200 dark:border-gray-600 px-4 py-3 bg-white/70 dark:bg-gray-700/50 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-200" 
            />
          </label>
          <label className="block">
            <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email</div>
            <input 
              value={email} 
              disabled 
              className="w-full rounded-2xl border border-gray-200 dark:border-gray-600 px-4 py-3 bg-gray-100 dark:bg-gray-700 opacity-70 cursor-not-allowed" 
            />
          </label>
          <label className="block">
            <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Phone</div>
            <input 
              value={phone} 
              onChange={e=>setPhone(e.target.value)} 
              className="w-full rounded-2xl border border-gray-200 dark:border-gray-600 px-4 py-3 bg-white/70 dark:bg-gray-700/50 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-200" 
            />
          </label>
        </div>
      </div>
      
      <div className="rounded-3xl border border-white/20 bg-white/60 dark:bg-gray-800/60 backdrop-blur-xl p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-lg shadow-md">🎨</div>
          <h3 className="text-xl font-bold text-gray-800 dark:text-gray-200">Preferences</h3>
        </div>
        <label className="block">
          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Language</div>
          <select 
            value={lang} 
            onChange={e=>setLang(e.target.value)} 
            className="w-full rounded-2xl border border-gray-200 dark:border-gray-600 px-4 py-3 bg-white/70 dark:bg-gray-700/50 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-200"
          >
            <option value="en">English</option>
            <option value="am">Amharic</option>
            <option value="om">Afaan Oromo</option>
          </select>
        </label>
      </div>
      
      <div className="rounded-3xl border border-white/20 bg-white/60 dark:bg-gray-800/60 backdrop-blur-xl p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-pink-500 flex items-center justify-center text-lg shadow-md">🔒</div>
            <h3 className="text-xl font-bold text-gray-800 dark:text-gray-200">Security</h3>
          </div>
          {!showPasswordForm && (
            <button 
              onClick={() => setShowPasswordForm(true)} 
              className="rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white px-6 py-3 font-semibold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              🔑 Change Password
            </button>
          )}
        </div>

        {/* Success Message */}
        {passwordSuccess && (
          <div className="mb-6 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-2xl p-4 flex items-center gap-3">
            <div className="text-green-500 text-xl">✅</div>
            <p className="text-green-700 dark:text-green-300 font-medium">{passwordSuccess}</p>
          </div>
        )}

        {/* Error Message */}
        {passwordError && (
          <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-4 flex items-center gap-3">
            <div className="text-red-500 text-xl">❌</div>
            <p className="text-red-700 dark:text-red-300 font-medium">{passwordError}</p>
          </div>
        )}

        {/* Password Change Form */}
        {showPasswordForm && (
          <div className="space-y-6">
            <div className="space-y-4">
              <label className="block">
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Current Password</div>
                <input 
                  type="password"
                  value={currentPassword} 
                  onChange={e => setCurrentPassword(e.target.value)}
                  className="w-full rounded-2xl border border-gray-200 dark:border-gray-600 px-4 py-3 bg-white/70 dark:bg-gray-700/50 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-200"
                  placeholder="Enter your current password"
                />
              </label>
              
              <label className="block">
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">New Password</div>
                <input 
                  type="password"
                  value={newPassword} 
                  onChange={e => setNewPassword(e.target.value)}
                  className="w-full rounded-2xl border border-gray-200 dark:border-gray-600 px-4 py-3 bg-white/70 dark:bg-gray-700/50 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-200"
                  placeholder="Enter new password (min 6 characters)"
                />
              </label>
              
              <label className="block">
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Confirm New Password</div>
                <input 
                  type="password"
                  value={confirmPassword} 
                  onChange={e => setConfirmPassword(e.target.value)}
                  className="w-full rounded-2xl border border-gray-200 dark:border-gray-600 px-4 py-3 bg-white/70 dark:bg-gray-700/50 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-200"
                  placeholder="Confirm your new password"
                />
              </label>
            </div>

            <div className="flex items-center gap-4 pt-4 border-t border-gray-200 dark:border-gray-600">
              <button 
                onClick={handlePasswordChange}
                disabled={passwordLoading || !currentPassword || !newPassword || !confirmPassword}
                className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 disabled:from-gray-400 disabled:to-gray-500 text-white px-6 py-3 font-semibold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:cursor-not-allowed disabled:transform-none"
              >
                {passwordLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Changing...
                  </>
                ) : (
                  <>
                    🔄 Change Password
                  </>
                )}
              </button>
              
              <button 
                onClick={resetPasswordForm}
                disabled={passwordLoading}
                className="rounded-2xl bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 px-6 py-3 font-semibold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:cursor-not-allowed disabled:transform-none"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {!showPasswordForm && (
          <div className="text-sm text-gray-500 dark:text-gray-400">
            <p className="mb-2">🛡️ Keep your account secure by using a strong password</p>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li>Use at least 6 characters</li>
              <li>Include uppercase and lowercase letters</li>
              <li>Add numbers and special characters</li>
            </ul>
          </div>
        )}
      </div>
      
      <div className="flex justify-end">
        <button 
          onClick={save} 
          className="rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white px-8 py-4 text-lg font-semibold shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105"
        >
          💾 Save Changes
        </button>
      </div>
    </div>
  );
}

function RecentNotifications() {
  return (
    <div className="rounded-3xl border border-white/20 bg-white/60 dark:bg-gray-800/60 backdrop-blur-xl p-8 shadow-2xl">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-2xl shadow-lg">🔔</div>
        <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 dark:from-gray-200 dark:to-gray-400 bg-clip-text text-transparent">Recent Updates</h2>
      </div>
      <ul className="space-y-4">
        <li className="rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-200 dark:border-blue-700 p-5 flex items-center gap-4 shadow-lg">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-lg shadow-md">✅</div>
          <span className="text-blue-800 dark:text-blue-200 font-medium">Your application has been submitted successfully.</span>
        </li>
        <li className="rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border border-amber-200 dark:border-amber-700 p-5 flex items-center gap-4 shadow-lg">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center text-lg shadow-md">🎯</div>
          <span className="text-amber-800 dark:text-amber-200 font-medium">Field selection will open upon approval.</span>
        </li>
      </ul>
    </div>
  );
}

function StatusPill({ label, active, icon }: { label: string; active?: boolean; icon: string }) {
  return (
    <div className={`rounded-2xl px-6 py-4 border text-sm font-semibold flex items-center gap-3 transition-all duration-300 transform hover:scale-105 ${
      active 
        ? "bg-gradient-to-r from-green-400 to-emerald-500 border-green-300 text-white shadow-xl" 
        : "bg-white/50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 shadow-lg"
    }`}>
      <span className="text-xl">{icon}</span>
      <span className="font-semibold">{label}</span>
    </div>
  );
}
