"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import api from "@/lib/api";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
};

export default function AdminProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    // Simple admin guard
    try {
      const uStr = localStorage.getItem('user');
      if (uStr) {
        const u = JSON.parse(uStr);
        if (!u || (u.role !== 'admin' && u.role !== 'osto')) {
          window.location.href = '/';
          return;
        }
        setUser(u);
        setName(u.name || '');
        setEmail(u.email || '');
        setPhone(u.phone || '');
      }
    } catch {}
  }, []);

  const logout = () => { 
    localStorage.removeItem('token'); 
    localStorage.removeItem('user'); 
    window.location.href = '/'; 
  };

  const updateProfile = async () => {
    if (!name.trim() || !email.trim()) {
      setError('Name and email are required');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const updateData = { name: name.trim(), email: email.trim(), phone: phone.trim() || undefined };
      await api.put('/auth/profile', updateData);
      
      // Update localStorage
      const updatedUser = { ...user!, ...updateData };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      
      setSuccess('Profile updated successfully');
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const changePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('All password fields are required');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      await api.put('/auth/password', { 
        currentPassword, 
        newPassword 
      });
      
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Password changed successfully');
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      {/* Top bar */}
      <div className="rounded-lg border bg-background px-4 py-3 mb-6 flex items-center justify-between">
        <div className="font-semibold">Admin Profile Settings</div>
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
            <SidebarLink href="/admin/settings" label="Settings" />
            <SidebarLink href="/admin/settings/profile" label="Profile" active />
          </nav>
        </aside>

        {/* Main content */}
        <section className="space-y-6">
          <div className="rounded-lg border p-5 bg-white/60 dark:bg-white/5">
            <h1 className="text-xl font-semibold mb-2">Profile Settings</h1>
            <p className="text-sm text-black/60 dark:text-white/60">Manage your admin account information and security settings.</p>
          </div>

          {error && <div className="rounded border border-red-600 bg-red-50 text-red-700 p-3 text-sm">{error}</div>}
          {success && <div className="rounded border border-green-600 bg-green-50 text-green-700 p-3 text-sm">{success}</div>}

          {/* Profile Information */}
          <div className="rounded-lg border p-4">
            <h2 className="text-lg font-semibold mb-4">Profile Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded border px-3 py-2 text-sm bg-transparent"
                  placeholder="Enter your full name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded border px-3 py-2 text-sm bg-transparent"
                  placeholder="Enter your email"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Phone Number (Optional)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded border px-3 py-2 text-sm bg-transparent"
                  placeholder="Enter your phone number"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Role</label>
                <input
                  type="text"
                  value={user?.role || ''}
                  disabled
                  className="w-full rounded border px-3 py-2 text-sm bg-gray-100 dark:bg-gray-800 opacity-70"
                />
              </div>
            </div>
            <div className="mt-4">
              <button
                onClick={updateProfile}
                disabled={loading}
                className="rounded bg-foreground text-background px-4 py-2 text-sm font-semibold hover:opacity-90 disabled:opacity-50"
              >
                {loading ? 'Updating...' : 'Update Profile'}
              </button>
            </div>
          </div>

          {/* Change Password */}
          <div className="rounded-lg border p-4">
            <h2 className="text-lg font-semibold mb-4">Change Password</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium mb-1">Current Password</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded border px-3 py-2 text-sm bg-transparent"
                  placeholder="Enter current password"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded border px-3 py-2 text-sm bg-transparent"
                  placeholder="Enter new password"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded border px-3 py-2 text-sm bg-transparent"
                  placeholder="Confirm new password"
                />
              </div>
            </div>
            <div className="mt-4">
              <button
                onClick={changePassword}
                disabled={loading}
                className="rounded bg-red-600 text-white px-4 py-2 text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
              >
                {loading ? 'Changing...' : 'Change Password'}
              </button>
            </div>
          </div>

          {/* Account Information */}
          <div className="rounded-lg border p-4">
            <h2 className="text-lg font-semibold mb-4">Account Information</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-black/60 dark:text-white/60">User ID:</span>
                <span className="font-mono">{user?.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-black/60 dark:text-white/60">Role:</span>
                <span className="capitalize">{user?.role}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-black/60 dark:text-white/60">Account Type:</span>
                <span>Administrator</span>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <div className="rounded-lg border p-4">
            <h2 className="text-lg font-semibold mb-3">Quick Navigation</h2>
            <div className="flex flex-wrap gap-2">
              <Link href="/admin" className="rounded border px-3 py-2 text-sm hover:bg-black/[.05] dark:hover:bg-white/[.06]">
                Dashboard
              </Link>
              <Link href="/admin/settings" className="rounded border px-3 py-2 text-sm hover:bg-black/[.05] dark:hover:bg-white/[.06]">
                System Settings
              </Link>
              <Link href="/admin/review" className="rounded border px-3 py-2 text-sm hover:bg-black/[.05] dark:hover:bg-white/[.06]">
                Review Applications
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
