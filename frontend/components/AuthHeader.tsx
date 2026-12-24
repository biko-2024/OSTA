'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function AuthHeader() {
  const [user, setUser] = useState<User | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    // Check if user is logged in
    try {
      const userStr = localStorage.getItem('user');
      const token = localStorage.getItem('token');
      
      if (userStr && token) {
        const userData = JSON.parse(userStr);
        setUser(userData);
      }
    } catch (e) {
      console.error('Error parsing user data:', e);
      localStorage.removeItem('user');
      localStorage.removeItem('token');
    }
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showDropdown]);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setShowDropdown(false);
    router.push('/');
  };

  const getDashboardUrl = () => {
    if (!user) return '/';
    
    switch (user.role) {
      case 'admin':
      case 'osto':
        return '/admin';
      case 'student':
        return '/dashboard';
      case 'university':
        return '/university';
      default:
        return '/';
    }
  };

  const getRoleDisplayName = (role: string) => {
    switch (role) {
      case 'admin':
        return 'Admin';
      case 'osto':
        return 'OSTA';
      case 'student':
        return 'Student';
      case 'university':
        return 'University';
      default:
        return role;
    }
  };

  if (user) {
    return (
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="flex items-center gap-2 px-3 py-1.5 rounded border hover:bg-black/[.05] dark:hover:bg-white/[.06] text-sm"
        >
          <div className="w-6 h-6 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center font-medium">
            {user.name ? user.name.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
          </div>
          <span className="hidden sm:inline">{user.name || user.email}</span>
          <span className="text-xs text-gray-500">({getRoleDisplayName(user.role)})</span>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {showDropdown && (
          <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-gray-800 border rounded-lg shadow-lg z-50">
            <div className="p-3 border-b">
              <div className="font-medium text-sm">{user.name || user.email}</div>
              <div className="text-xs text-gray-500">{getRoleDisplayName(user.role)}</div>
            </div>
            <div className="py-1">
              <Link
                href={getDashboardUrl()}
                className="block px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700"
                onClick={() => setShowDropdown(false)}
              >
                Dashboard
              </Link>
              {(user.role === 'admin' || user.role === 'osto') && (
                <Link
                  href="/admin/settings/profile"
                  className="block px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700"
                  onClick={() => setShowDropdown(false)}
                >
                  Profile Settings
                </Link>
              )}
              {user.role === 'student' && (
                <Link
                  href="/dashboard/profile"
                  className="block px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700"
                  onClick={() => setShowDropdown(false)}
                >
                  Profile Settings
                </Link>
              )}
              <button
                onClick={logout}
                className="block w-full text-left px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-red-600"
              >
                Logout
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <Link href="/login" className="inline-flex items-center justify-center rounded border px-3 py-1.5 text-sm font-medium hover:bg-black/[.05] dark:hover:bg-white/[.06]">
        Login
      </Link>
      <Link href="/register" className="inline-flex items-center justify-center rounded bg-foreground text-background px-3 py-1.5 text-sm font-medium hover:opacity-90">
        Register
      </Link>
    </>
  );
}
