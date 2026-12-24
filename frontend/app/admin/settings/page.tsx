"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function AdminSettingsPage() {
  useEffect(() => {
    // Simple admin guard
    try {
      const uStr = localStorage.getItem('user');
      if (uStr) {
        const u = JSON.parse(uStr);
        if (!u || (u.role !== 'admin' && u.role !== 'osto')) window.location.href = '/';
      }
    } catch {}
  }, []);

  const logout = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); window.location.href = '/'; };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      {/* Top bar */}
      <div className="rounded-lg border bg-background px-4 py-3 mb-6 flex items-center justify-between">
        <div className="font-semibold">System Settings</div>
        <div className="flex items-center gap-3">
          <button className="relative rounded-full border p-2" aria-label="Notifications">🔔</button>
          <button onClick={logout} className="rounded border px-3 py-1.5 text-sm hover:bg-black/[.05] dark:hover:bg-white/[.06]">Logout</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6">
        {/* Sidebar */}
        <aside className="rounded-lg border bg-background p-4 h-max sticky top-[80px]">
          <nav className="space-y-1 text-sm">
            <div className="pb-2 text-xs font-semibold uppercase text-black/60 dark:text-white/60">Admin Menu</div>
            <SidebarLink href="/admin" label="Dashboard (Overview)" />

            <div className="pt-3 text-xs font-semibold uppercase text-black/60 dark:text-white/60">Applications</div>
            <SidebarLink href="/admin/applications" label="View All Applications" />
            <SidebarLink href="/admin/review" label="Pending Approvals" />

            <div className="pt-3 text-xs font-semibold uppercase text-black/60 dark:text-white/60">Internship Fields</div>
            <SidebarLink href="/admin/fields" label="Add / Edit Fields" />

            <div className="pt-3 text-xs font-semibold uppercase text-black/60 dark:text-white/60">System</div>
            <SidebarLink href="/admin/universities" label="Universities" disabled />
            <SidebarLink href="/admin/students" label="Students" disabled />
            <SidebarLink href="/admin/settings" label="Settings" active />
          </nav>
        </aside>

        {/* Main content */}
        <section className="space-y-6">
          <div className="rounded-lg border p-5 bg-white/60 dark:bg-white/5">
            <h1 className="text-xl font-semibold mb-2">System Settings</h1>
            <p className="text-sm text-black/60 dark:text-white/60">Configure system-wide settings and preferences.</p>
          </div>

          <div className="rounded-lg border p-4">
            <h2 className="text-lg font-semibold mb-3">Planned Features</h2>
            <ul className="space-y-2 text-sm">
              <li>• System configuration</li>
              <li>• Email templates</li>
              <li>• Notification settings</li>
              <li>• Application deadlines</li>
              <li>• Document requirements</li>
              <li>• User role management</li>
            </ul>
          </div>

          <div className="rounded-lg border p-4">
            <h2 className="text-lg font-semibold mb-3">Current Configuration</h2>
            <p className="text-sm text-black/60 dark:text-white/60">
              System settings are currently managed through environment variables and database configuration.
            </p>
            <div className="mt-3">
              <Link href="/admin" className="rounded bg-foreground text-background px-3 py-2 text-sm font-semibold hover:opacity-90">
                Back to Dashboard
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function SidebarLink({ href, label, active, disabled }: { href: string; label: string; active?: boolean; disabled?: boolean }) {
  if (disabled) {
    return (
      <div className="block rounded px-3 py-2 text-black/40 dark:text-white/40 cursor-not-allowed">
        {label} <span className="text-xs">(Coming Soon)</span>
      </div>
    );
  }

  return (
    <Link href={href} className={`block rounded px-3 py-2 hover:bg-black/[.05] dark:hover:bg-white/[.06] ${active ? 'bg-black/[.05] dark:bg-white/[.06] font-medium' : ''}`}>
      {label}
    </Link>
  );
}
