"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '../../../lib/api';
import SidebarLink from '../../../components/SidebarLink';

type AppItem = {
  _id: string;
  status: string;
  createdAt?: string;
  studentId?: string; // not populated in this list
  universityId?: string; // not populated in this list
};

type DocItem = {
  _id: string;
  filename: string;
  mimeType?: string;
  size?: number;
};

export default function AdminReviewPage() {
  const [apps, setApps] = useState<AppItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [expanded, setExpanded] = useState<string | null>(null);
  const [docs, setDocs] = useState<Record<string, DocItem[]>>({});
  const [docPreview, setDocPreview] = useState<{ url: string; type: string } | null>(null);

  const logout = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); window.location.href = '/'; };

  const [actionComments, setActionComments] = useState<Record<string, string>>({});

  const reloadApps = async () => {
    try {
      setLoading(true);
      const res = await api.get('/applications', { params: { status: 'submitted' } });
      setApps(res.data?.applications || []);
      setError(null);
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message || 'Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const decide = async (appId: string, action: 'approve' | 'reject' | 'request_more_docs') => {
    try {
      const comment = actionComments[appId] || '';
      await api.post(`/applications/${appId}/decision`, { action, comment });
      await reloadApps();
      alert(`Application ${action.replace('_', ' ')}.`);
    } catch (e: any) {
      alert(e?.response?.data?.error || e.message || 'Failed');
    }
  };

  useEffect(() => {
    reloadApps();
  }, []);

  const toggleViewDocs = async (appId: string) => {
    if (expanded === appId) {
      setExpanded(null);
      return;
    }
    setExpanded(appId);
    if (!docs[appId]) {
      try {
        const res = await api.get(`/applications/${appId}/documents`);
        setDocs((prev) => ({ ...prev, [appId]: res.data?.documents || [] }));
      } catch (e: any) {
        alert(e?.response?.data?.error || e.message || 'Failed to load documents');
      }
    }
  };

  const downloadDoc = async (docId: string, filename: string) => {
    try {
      const res = await api.get(`/applications/documents/${docId}/download`, { responseType: 'blob' });
      const blob = res.data as Blob;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'document';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      alert(e?.response?.data?.error || e.message || 'Download failed');
    }
  };

  const previewDoc = async (docId: string, mimeType?: string) => {
    try {
      const res = await api.get(`/applications/documents/${docId}/download`, { responseType: 'blob' });
      const blob = res.data as Blob;
      const url = URL.createObjectURL(blob);
      setDocPreview({ url, type: mimeType || 'application/octet-stream' });
    } catch (e: any) {
      alert(e?.response?.data?.error || e.message || 'Preview failed');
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

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block rounded-xl border bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 p-6 h-max sticky top-[80px] shadow-sm">
          <nav className="space-y-2 text-sm">
            <div className="pb-3 text-xs font-bold uppercase text-gray-600 dark:text-gray-400 tracking-wider">📊 Admin Menu</div>
            <SidebarLink href="/admin" label="Dashboard (Overview)" icon="🏠" active={false} />

            <div className="pt-4 pb-2 text-xs font-bold uppercase text-blue-600 dark:text-blue-400 tracking-wider">📋 Applications</div>
            <SidebarLink href="/admin/applications" label="View All Applications" icon="📋" />
            <SidebarLink href="/admin/review" label="Pending Approvals" icon="⏳" active={true} />
            <SidebarLink href="/admin/applications?status=approved" label="Approved" icon="✅" />
            <SidebarLink href="/admin/applications?status=rejected" label="Rejected" icon="❌" />

            <div className="pt-4 pb-2 text-xs font-bold uppercase text-green-600 dark:text-green-400 tracking-wider">🏢 Internship Fields</div>
            <SidebarLink href="/admin/fields" label="Add / Edit Fields" icon="🏢" disabled={true} />
            <SidebarLink href="/admin/fields?view=quotas" label="Set Quotas" icon="📊" disabled={true} />
            <SidebarLink href="/admin/fields?view=tracking" label="Track Filled vs Remaining" icon="📈" disabled={true} />

            <div className="pt-4 pb-2 text-xs font-bold uppercase text-purple-600 dark:text-purple-400 tracking-wider">🎓 Universities (Optional)</div>
            <SidebarLink href="/admin/universities" label="Universities" icon="🎓" disabled={true} />

            <div className="pt-4 pb-2 text-xs font-bold uppercase text-orange-600 dark:text-orange-400 tracking-wider">👥 Students Management</div>
            <SidebarLink href="/admin/students" label="Students" icon="👥" disabled={true} />

            <div className="pt-4 pb-2 text-xs font-bold uppercase text-gray-600 dark:text-gray-400 tracking-wider">⚙️ Settings</div>
            <SidebarLink href="/admin/settings/profile" label="Profile Settings" icon="👤" />
            <SidebarLink href="/admin/settings/applications" label="System Settings" icon="⚙️" disabled={true} />

            <div className="pt-4">
              <button onClick={logout} className="w-full rounded-lg bg-gradient-to-r from-red-500 to-red-600 text-white px-4 py-3 font-medium hover:from-red-600 hover:to-red-700 transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105">
                🚪 Logout
              </button>
            </div>
          </nav>
        </aside>

        {/* Main content */}
        <section className="space-y-6">
          <div className="rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white p-4 sm:p-6 shadow-lg">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold mb-2">Pending Applications</h1>
                <p className="text-blue-100 opacity-90 text-sm sm:text-base">Click View to see uploaded documents and make decisions.</p>
              </div>
              <div className="text-2xl sm:text-4xl">⏳</div>
            </div>
          </div>

          {loading && <div className="text-sm">Loading...</div>}
          {error && <div className="text-sm text-red-600">{error}</div>}

          {!loading && !error && (
            <>
              {/* Desktop Table View */}
              <div className="hidden lg:block rounded-xl border bg-white dark:bg-gray-800 shadow-sm overflow-hidden">
                <table className="min-w-full text-sm">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800">
                    <tr>
                      <Th>📋 Application ID</Th>
                      <Th>📊 Status</Th>
                      <Th>📅 Created</Th>
                      <Th>⚡ Action</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {apps.map((a) => (
                      <React.Fragment key={a._id}>
                        <tr>
                          <Td>
                            <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-xs font-mono">{a._id}</code>
                          </Td>
                          <Td>
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300">
                              ⏳ {a.status}
                            </span>
                          </Td>
                          <Td className="text-gray-600 dark:text-gray-400">{a.createdAt ? new Date(a.createdAt).toLocaleString() : '—'}</Td>
                          <Td>
                            <div className="flex gap-2">
                              <button onClick={() => toggleViewDocs(a._id)} className="rounded-lg border-2 border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 hover:border-blue-300 dark:border-blue-700 dark:text-blue-300 dark:hover:bg-blue-900/20 transition-all duration-200">
                                👁️ View
                              </button>
                              <Link href={`/admin/applications/${a._id}`} className="rounded-lg border-2 border-green-200 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-50 hover:border-green-300 dark:border-green-700 dark:text-green-300 dark:hover:bg-green-900/20 transition-all duration-200">
                                🔗 Open
                              </Link>
                            </div>
                          </Td>
                        </tr>
                        {expanded === a._id && (
                          <tr>
                            <td colSpan={4} className="px-6 py-4 border-t bg-gray-50 dark:bg-gray-800/50">
                              <div className="rounded-xl border bg-white dark:bg-gray-800 p-4 shadow-sm">
                                <div className="flex items-center gap-2 font-semibold mb-3 text-gray-800 dark:text-gray-200">
                                  <span className="text-lg">📄</span>
                                  <span>Documents</span>
                                </div>
                                {!docs[a._id] && <div className="text-xs">Loading documents...</div>}
                                {docs[a._id] && docs[a._id].length === 0 && (
                                  <div className="text-xs text-black/60 dark:text-white/60">No documents uploaded.</div>
                                )}
                                {docs[a._id] && docs[a._id].length > 0 && (
                                  <ul className="space-y-3 text-sm">
                                    {docs[a._id]?.map((d) => (
                                      <li key={d._id} className="flex items-center justify-between gap-3 rounded-lg border-2 border-gray-200 dark:border-gray-600 px-4 py-3 bg-gray-50 dark:bg-gray-700/50">
                                        <div className="truncate flex items-center gap-2">
                                          <span className="text-lg">📎</span>
                                          <div>
                                            <span className="font-medium text-gray-800 dark:text-gray-200">{d.filename}</span>
                                            <div className="text-xs text-gray-500 dark:text-gray-400">{d.mimeType || ''}</div>
                                          </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <button onClick={() => previewDoc(d._id, d.mimeType)} className="rounded-lg border-2 border-purple-200 px-3 py-1.5 text-xs font-medium text-purple-700 hover:bg-purple-50 hover:border-purple-300 dark:border-purple-700 dark:text-purple-300 dark:hover:bg-purple-900/20 transition-all duration-200">
                                            👁️ Preview
                                          </button>
                                          <button onClick={() => downloadDoc(d._id, d.filename)} className="rounded-lg border-2 border-indigo-200 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50 hover:border-indigo-300 dark:border-indigo-700 dark:text-indigo-300 dark:hover:bg-indigo-900/20 transition-all duration-200">
                                            💾 Download
                                          </button>
                                        </div>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                                <div className="mt-4 border-t border-gray-200 dark:border-gray-600 pt-4">
                                  <div className="flex items-center gap-2 text-sm font-semibold mb-3 text-gray-800 dark:text-gray-200">
                                    <span className="text-lg">⚖️</span>
                                    <span>Decision</span>
                                  </div>
                                  <textarea
                                    placeholder="Optional comment or reason for your decision..."
                                    className="w-full rounded-lg border-2 border-gray-200 dark:border-gray-600 px-3 py-2 text-sm mb-3 bg-white dark:bg-gray-700 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200"
                                    rows={3}
                                    value={actionComments[a._id] || ''}
                                    onChange={(e)=> setActionComments(prev => ({ ...prev, [a._id]: e.target.value }))}
                                  />
                                  <div className="flex flex-wrap gap-3">
                                    <button onClick={()=>decide(a._id,'approve')} className="rounded-lg bg-gradient-to-r from-green-500 to-green-600 text-white px-4 py-2 text-sm font-medium hover:from-green-600 hover:to-green-700 transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105">
                                      ✅ Approve
                                    </button>
                                    <button onClick={()=>decide(a._id,'reject')} className="rounded-lg bg-gradient-to-r from-red-500 to-red-600 text-white px-4 py-2 text-sm font-medium hover:from-red-600 hover:to-red-700 transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105">
                                      ❌ Reject
                                    </button>
                                    <button onClick={()=>decide(a._id,'request_more_docs')} className="rounded-lg bg-gradient-to-r from-orange-500 to-orange-600 text-white px-4 py-2 text-sm font-medium hover:from-orange-600 hover:to-orange-700 transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105">
                                      📄 Request More Docs
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                    {apps.length === 0 && (
                      <tr>
                        <Td colSpan={4}>No pending applications.</Td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="lg:hidden space-y-4">
                {apps.map((a) => (
                  <div key={a._id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-sm text-gray-500">📋</span>
                            <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-xs font-mono">{a._id}</code>
                          </div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-sm text-gray-500">📅</span>
                            <span className="text-sm text-gray-600 dark:text-gray-400">
                              {a.createdAt ? new Date(a.createdAt).toLocaleString() : '—'}
                            </span>
                          </div>
                        </div>
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300">
                          ⏳ {a.status}
                        </span>
                      </div>
                      
                      <div className="flex gap-2 mb-4">
                        <button 
                          onClick={() => toggleViewDocs(a._id)} 
                          className="flex-1 rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700 transition-colors"
                        >
                          👁️ {expanded === a._id ? 'Hide Details' : 'View Details'}
                        </button>
                        <Link 
                          href={`/admin/applications/${a._id}`} 
                          className="flex-1 text-center rounded-lg border-2 border-green-200 px-4 py-2 text-sm font-medium text-green-700 hover:bg-green-50 hover:border-green-300 dark:border-green-700 dark:text-green-300 dark:hover:bg-green-900/20 transition-colors"
                        >
                          🔗 Open
                        </Link>
                      </div>
                    </div>
                    
                    {expanded === a._id && (
                      <div className="border-t border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-800/50">
                        <div className="space-y-4">
                          <div>
                            <div className="flex items-center gap-2 font-semibold mb-3 text-gray-800 dark:text-gray-200">
                              <span className="text-lg">📄</span>
                              <span>Documents</span>
                            </div>
                            {!docs[a._id] && <div className="text-xs">Loading documents...</div>}
                            {docs[a._id] && docs[a._id].length === 0 && (
                              <div className="text-xs text-black/60 dark:text-white/60">No documents uploaded.</div>
                            )}
                            {docs[a._id] && docs[a._id].length > 0 && (
                              <div className="space-y-3">
                                {docs[a._id]?.map((d) => (
                                  <div key={d._id} className="rounded-lg border border-gray-200 dark:border-gray-600 p-3 bg-white dark:bg-gray-700">
                                    <div className="flex items-center gap-2 mb-2">
                                      <span className="text-lg">📎</span>
                                      <div className="flex-1">
                                        <div className="font-medium text-gray-800 dark:text-gray-200 text-sm">{d.filename}</div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400">{d.mimeType || ''}</div>
                                      </div>
                                    </div>
                                    <div className="flex gap-2">
                                      <button 
                                        onClick={() => previewDoc(d._id, d.mimeType)} 
                                        className="flex-1 rounded-lg bg-purple-600 text-white px-3 py-2 text-xs font-medium hover:bg-purple-700 transition-colors"
                                      >
                                        👁️ Preview
                                      </button>
                                      <button 
                                        onClick={() => downloadDoc(d._id, d.filename)} 
                                        className="flex-1 rounded-lg bg-indigo-600 text-white px-3 py-2 text-xs font-medium hover:bg-indigo-700 transition-colors"
                                      >
                                        💾 Download
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          
                          <div className="border-t border-gray-200 dark:border-gray-600 pt-4">
                            <div className="flex items-center gap-2 text-sm font-semibold mb-3 text-gray-800 dark:text-gray-200">
                              <span className="text-lg">⚖️</span>
                              <span>Decision</span>
                            </div>
                            <textarea
                              placeholder="Optional comment or reason for your decision..."
                              className="w-full rounded-lg border border-gray-200 dark:border-gray-600 px-3 py-2 text-sm mb-3 bg-white dark:bg-gray-700 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200"
                              rows={3}
                              value={actionComments[a._id] || ''}
                              onChange={(e)=> setActionComments(prev => ({ ...prev, [a._id]: e.target.value }))}
                            />
                            <div className="space-y-2">
                              <button 
                                onClick={()=>decide(a._id,'approve')} 
                                className="w-full rounded-lg bg-gradient-to-r from-green-500 to-green-600 text-white px-4 py-3 text-sm font-medium hover:from-green-600 hover:to-green-700 transition-all duration-200 shadow-sm"
                              >
                                ✅ Approve Application
                              </button>
                              <div className="grid grid-cols-2 gap-2">
                                <button 
                                  onClick={()=>decide(a._id,'reject')} 
                                  className="rounded-lg bg-gradient-to-r from-red-500 to-red-600 text-white px-4 py-2 text-sm font-medium hover:from-red-600 hover:to-red-700 transition-all duration-200 shadow-sm"
                                >
                                  ❌ Reject
                                </button>
                                <button 
                                  onClick={()=>decide(a._id,'request_more_docs')} 
                                  className="rounded-lg bg-gradient-to-r from-orange-500 to-orange-600 text-white px-4 py-2 text-sm font-medium hover:from-orange-600 hover:to-orange-700 transition-all duration-200 shadow-sm"
                                >
                                  📄 More Docs
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                
                {apps.length === 0 && (
                  <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-8 text-center">
                    <div className="text-4xl mb-4">⏳</div>
                    <p className="text-gray-500 dark:text-gray-400">No pending applications.</p>
                  </div>
                )}
              </div>
            </>
          )}

          {docPreview && (
            <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => {
              URL.revokeObjectURL(docPreview.url);
              setDocPreview(null);
            }}>
              <div className="bg-white dark:bg-neutral-900 rounded shadow-xl max-w-5xl w-full h-[80vh] overflow-hidden" onClick={(e)=>e.stopPropagation()}>
                <div className="flex items-center justify-between border-b px-3 py-2">
                  <div className="font-semibold text-sm">Preview</div>
                  <button onClick={() => { URL.revokeObjectURL(docPreview.url); setDocPreview(null); }} className="text-sm">✖</button>
                </div>
                <div className="h-full w-full">
                  {docPreview.type?.startsWith('image/') ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={docPreview.url} alt="preview" className="object-contain h-full w-full" />
                  ) : (
                    <iframe src={docPreview.url} className="h-full w-full" />
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}


function Th({ children }: { children: React.ReactNode }) {
  return <th className="text-left px-6 py-4 border-b border-gray-200 dark:border-gray-600 font-semibold text-gray-800 dark:text-gray-200">{children}</th>;
}
function Td({ children, colSpan, className }: { children: React.ReactNode; colSpan?: number; className?: string }) {
  return <td className={`px-6 py-4 border-b border-gray-100 dark:border-gray-700 ${className || ''}`} colSpan={colSpan}>{children}</td>;
}
