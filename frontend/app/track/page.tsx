"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

export default function TrackPage() {
  const apiBase = useMemo(() => process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000', []);
  const [apps, setApps] = useState<Array<any>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const userStr = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
  const user = userStr ? safeParse(userStr) : null;

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${apiBase}/applications`, { headers: { Authorization: `Bearer ${token}` } });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load applications');
        setApps(json.applications || []);
        setError(null);
      } catch (e: any) {
        setError(e.message || 'Failed to load applications');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [apiBase, token]);

  const filtered = apps.filter(a => !filter || (a._id?.toLowerCase().includes(filter.toLowerCase()) || a.status?.toLowerCase().includes(filter.toLowerCase())));

  if (!token) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 space-y-6">
        <h1 className="text-2xl font-semibold">Track Application</h1>
        <p className="text-sm text-black/60 dark:text-white/60">Login to view your application status and download your approval letter when available.</p>
        <div className="flex gap-3">
          <Link href="/login" className="rounded bg-foreground text-background px-4 py-2 text-sm font-semibold hover:opacity-90">Login</Link>
          <Link href="/register" className="rounded border px-4 py-2 text-sm hover:bg-black/[.05] dark:hover:bg-white/[.06]">Register</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-semibold">Track Application</h1>
        <div className="text-sm text-black/60 dark:text-white/60">{user?.name ? `Welcome, ${user.name}` : ''}</div>
      </div>

      <div className="rounded border p-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="font-semibold">Your Applications</div>
          <input
            value={filter}
            onChange={(e)=>setFilter(e.target.value)}
            placeholder="Filter by ID or status"
            className="rounded border px-3 py-2 text-sm bg-transparent"
          />
        </div>
        {loading && <div className="mt-3 text-sm">Loading…</div>}
        {error && <div className="mt-3 text-sm text-red-600">{error}</div>}
        {!loading && !error && (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm border">
              <thead className="bg-black/[.05] dark:bg-white/[.06]">
                <tr>
                  <Th>ID</Th>
                  <Th>Status</Th>
                  <Th>Submitted</Th>
                  <Th>Reviewed</Th>
                  <Th>Actions</Th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a._id} className="hover:bg-black/[.03] dark:hover:bg-white/[.04]">
                    <Td>{a._id}</Td>
                    <Td>{a.status}</Td>
                    <Td>{a.submittedAt ? new Date(a.submittedAt).toLocaleString() : '—'}</Td>
                    <Td>{a.reviewedAt ? new Date(a.reviewedAt).toLocaleString() : '—'}</Td>
                    <Td>
                      <div className="flex items-center gap-2">
                        <Link href={`/applications/${a._id}`} className="rounded border px-2 py-1 hover:bg-black/[.05] dark:hover:bg-white/[.06]">Open</Link>
                        {a.status === 'approved' && (
                          <Link href="/dashboard" className="rounded border px-2 py-1 hover:bg-black/[.05] dark:hover:bg-white/[.06]">Download Letter</Link>
                        )}
                      </div>
                    </Td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <Td colSpan={5}>No applications found.</Td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded border p-4">
        <div className="font-semibold">Need to apply?</div>
        <p className="text-sm text-black/60 dark:text-white/60">Start a new application with your personal information and required documents.</p>
        <div className="mt-2">
          <Link href="/apply" className="rounded bg-foreground text-background px-4 py-2 text-sm font-semibold hover:opacity-90">Apply Now</Link>
        </div>
      </div>
    </main>
  );
}

function safeParse(s: string) {
  try { return JSON.parse(s); } catch { return null; }
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="text-left px-3 py-2 border-b">{children}</th>;
}
function Td({ children, colSpan }: { children: React.ReactNode; colSpan?: number }) {
  return <td className="px-3 py-2 border-b" colSpan={colSpan}>{children}</td>;
}
