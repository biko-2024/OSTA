"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast, Toaster } from "react-hot-toast";

export default function AdminApplicationDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id;

  const apiBase = useMemo(() => process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000', []);
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [app, setApp] = useState<any>(null);
  const [docs, setDocs] = useState<Array<any>>([]);
  const [comment, setComment] = useState<string>('');
  const [signature, setSignature] = useState<any>(null);

  const load = async () => {
    if (!token || !id) return;
    try {
      setLoading(true);
      const res = await fetch(`${apiBase}/applications/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load application');
      setApp(json.application);
      const r2 = await fetch(`${apiBase}/applications/${id}/documents`, { headers: { Authorization: `Bearer ${token}` } });
      const j2 = await r2.json();
      if (r2.ok) setDocs(j2.documents || []);
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  useEffect(() => {
    const fetchSignature = async () => {
      if (!token) return;
      try {
        const res = await fetch(`${apiBase}/signatures/current`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const json = await res.json();
          setSignature(json.signature);
        }
      } catch (e) {
        console.error('Failed to fetch signature', e);
      }
    };
    fetchSignature();
  }, [token, apiBase]);

  const decide = async (action: 'approve'|'reject'|'request_more_docs') => {
    if (!token || !id) return;
    try {
      const res = await fetch(`${apiBase}/applications/${id}/decision`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ action, comment }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Decision failed');
      toast.success(json.message || 'Decision processed successfully!');
      
      // Show success message based on action
      if (action === 'approve') {
        toast.success('Application has been approved successfully!');
      } else if (action === 'reject') {
        toast.error('Application has been rejected.');
      } else if (action === 'request_more_docs') {
        toast.success('Request for more documents has been sent.');
      }
      
      await load();
    } catch (e: any) {
      toast.error(e.message || 'Failed to process decision');
    }
  };

  const signAndApprove = async () => {
    if (!token || !id || !signature) {
      toast.error('No signature uploaded or user not authenticated.');
      return;
    }

    try {
      const res = await fetch(`${apiBase}/signatures/sign/${id}`, { 
        method: 'POST', 
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ comment })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to sign and approve');
      toast.success('Application signed and approved successfully!');
      await load(); // Reload application data
    } catch (e: any) {
      toast.error(e.message || 'Failed to sign and approve');
    }
  };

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
      toast.error(e.message || 'Download failed');
    }
  };

  const viewDoc = async (docId: string) => {
    if (!token) return;
    try {
      const res = await fetch(`${apiBase}/applications/documents/${docId}/download`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('View failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (e: any) {
      toast.error(e.message || 'View failed');
    }
  };

  const StatusBadge = ({ status }: { status: string }) => {
    const baseClasses = 'px-2.5 py-0.5 text-xs font-semibold rounded-full inline-block';
    const statusMap: { [key: string]: string } = {
      pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300',
      submitted: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300',
      approved: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
      rejected: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300',
    };
    return <span className={`${baseClasses} ${statusMap[status] || 'bg-gray-100 text-gray-800'}`}>{status}</span>;
  };

  return (
    <main className="bg-gray-50 dark:bg-gray-900/95 min-h-screen p-4 sm:p-6 lg:p-8">
      <Toaster position="top-center" reverseOrder={false} />
      <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <button onClick={()=>router.back()} className="flex items-center gap-2 rounded-lg border border-gray-300 dark:border-gray-700 px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
          Back to Applications
        </button>
        {app && <StatusBadge status={app.status} />}
      </div>

      {loading && <div className="text-sm">Loading…</div>}
      {error && <div className="text-sm text-red-600">{error}</div>}

      {app && (
        <>
          <section className="bg-white dark:bg-gray-800/50 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h1 className="text-xl font-bold text-gray-800 dark:text-gray-100">Application <span className="font-mono text-gray-600 dark:text-gray-400">#{app._id}</span></h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{app.title || 'Internship Application'}</p>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
              <div className="space-y-1">
                <div className="text-gray-500 dark:text-gray-400">Student</div>
                <div className="font-semibold text-gray-800 dark:text-gray-100">{app.studentId?.name || '—'} ({app.studentId?.email || '—'})</div>
              </div>
              <div className="space-y-1">
                <div className="text-gray-500 dark:text-gray-400">University</div>
                <div className="font-semibold text-gray-800 dark:text-gray-100">{app.universityId?.name || '—'}</div>
              </div>
              <div className="space-y-1">
                <div className="text-gray-500 dark:text-gray-400">Department</div>
                <div className="font-semibold text-gray-800 dark:text-gray-100">{app.department || '—'}</div>
              </div>
            </div>
          </section>

          <section className="bg-white dark:bg-gray-800/50 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="p-6">
              <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-4">Documents</h2>
              {docs.length === 0 && <div className="text-center py-8 text-gray-500 dark:text-gray-400">No documents uploaded.</div>}
              {docs.length > 0 && (
                <ul className="space-y-3">
                  {docs.map((d:any) => (
                    <li key={d._id} className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 dark:border-gray-700 p-3 hover:bg-gray-50 dark:hover:bg-gray-900/40 transition-colors">
                      <div className="truncate flex items-center gap-3">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                        <div>
                          <div className="font-semibold text-gray-800 dark:text-gray-100 truncate">{d.filename}</div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">{d.mimeType || ''}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button onClick={() => viewDoc(d._id)} className="rounded-md bg-white dark:bg-gray-700/80 border border-gray-300 dark:border-gray-600 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">View</button>
                        <button onClick={() => downloadDoc(d._id, d.filename)} className="rounded-md bg-blue-600 text-white px-3 py-1.5 text-xs font-semibold hover:bg-blue-700 transition-colors shadow-sm">Download</button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="bg-white dark:bg-gray-800/50 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="p-6">
              <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-4">Decision</h2>
              <textarea
                placeholder="Provide a reason for your decision (optional for approval)"
                className="w-full rounded-lg border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 p-3 text-sm focus:ring-blue-500 focus:border-blue-500 transition"
                rows={4}
                value={comment}
                onChange={e=>setComment(e.target.value)}
              />
              <div className="flex flex-wrap items-center justify-end gap-3 mt-4">
                <button onClick={()=>decide('request_more_docs')} className="rounded-lg border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">Request More Docs</button>
                <button onClick={()=>decide('reject')} className="rounded-lg bg-red-600 text-white px-4 py-2 text-sm font-semibold hover:bg-red-700 transition-colors shadow-sm">Reject</button>
                <button onClick={()=>decide('approve')} className="rounded-lg bg-green-600 text-white px-4 py-2 text-sm font-semibold hover:bg-green-700 transition-colors shadow-sm">Approve</button>
                {signature && <button onClick={signAndApprove} className="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm">Sign & Approve</button>}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
    </main>
  );
}
