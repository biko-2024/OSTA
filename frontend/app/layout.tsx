'use client';

import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import logo from "@/srs/image/logo.jpg";
import { Geist, Geist_Mono } from "next/font/google";
import AuthHeader from "../components/AuthHeader";
import { LanguageProvider, useLanguage } from "../lib/language-context";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

function HeaderComponent() {
  const { t, language } = useLanguage();
  
  return (
    <header className="sticky top-0 z-50 bg-background/80 backdrop-blur border-b">
      <div className="mx-auto max-w-7xl px-4">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-4 py-3">
          {/* Left: Logo + System Name */}
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative">
              <Image
                src={logo}
                alt="Oromia Science & Technology logo"
                className="h-12 w-12 rounded-xl object-cover shadow-lg ring-2 ring-blue-500/20 flex-shrink-0"
              />
              <div className="absolute -bottom-1 -right-1 h-4 w-4 bg-green-500 rounded-full border-2 border-white dark:border-gray-800"></div>
            </div>
            <div className="flex flex-col min-w-0">
              <div className={`font-bold text-gray-900 dark:text-white leading-tight ${
                language === 'om' 
                  ? 'text-sm sm:text-base lg:text-lg' 
                  : 'text-base sm:text-lg lg:text-xl'
              }`}>
                OSTA
              </div>
              {language !== 'om' && (
                <div className="text-gray-600 dark:text-gray-400 font-medium leading-tight text-sm">
                  {language === 'am' ? 'የኢንተርንሺፕ አስተዳደር ስርዓት' : 'Internship Management'}
                </div>
              )}
            </div>
          </div>

          {/* Center: Navigation Links */}
          <NavigationLinks />

          {/* Right: Language + Auth Buttons */}
          <div className="flex items-center justify-end gap-3">
            <LanguageSelector />
            <AuthHeader />
          </div>
        </div>

        {/* Mobile: simple nav */}
        <MobileNavigation />
      </div>
    </header>
  );
}

function NavigationLinks() {
  const { t, language } = useLanguage();
  
  return (
    <nav className={`hidden md:flex items-center justify-center gap-4 lg:gap-6 ${
      language === 'om' ? 'text-xs lg:text-sm' : 'text-sm'
    }`}>
      <Link href="/" className="hover:underline whitespace-nowrap">{t('home')}</Link>
      <Link href="/apply" className={`px-2 lg:px-3 py-1.5 rounded bg-foreground text-background font-medium hover:opacity-90 whitespace-nowrap ${
        language === 'om' ? 'text-xs lg:text-sm' : ''
      }`}>{t('applyNow')}</Link>
      <Link href="/track" className="hover:underline whitespace-nowrap">{t('trackApplication')}</Link>
      <Link href="/announcements" className="hover:underline whitespace-nowrap">{t('announcements')}</Link>
      <Link href="/faq" className="hover:underline whitespace-nowrap">{t('faq')}</Link>
      <Link href="/contact" className="hover:underline whitespace-nowrap">{t('contact')}</Link>
    </nav>
  );
}

function MobileNavigation() {
  const { t, language } = useLanguage();
  
  return (
    <nav className={`md:hidden flex flex-wrap items-center justify-center gap-3 border-t py-2 ${
      language === 'om' ? 'text-xs' : 'text-sm'
    }`}>
      <Link href="/" className="hover:underline px-1">{t('home')}</Link>
      <Link href="/apply" className={`px-2 py-1 rounded bg-foreground text-background font-medium ${
        language === 'om' ? 'text-xs' : 'text-sm'
      }`}>{t('applyNow')}</Link>
      <Link href="/track" className="hover:underline px-1">{t('trackApplication')}</Link>
      <Link href="/announcements" className="hover:underline px-1">{t('announcements')}</Link>
      <Link href="/faq" className="hover:underline px-1">{t('faq')}</Link>
      <Link href="/contact" className="hover:underline px-1">{t('contact')}</Link>
    </nav>
  );
}

function LanguageSelector() {
  const { language, setLanguage } = useLanguage();
  
  return (
    <div className="flex items-center gap-1 text-sm">
      <span className="hidden sm:inline">🌐</span>
      <select 
        id="lang" 
        name="lang" 
        value={language}
        onChange={(e) => setLanguage(e.target.value as any)}
        className="border rounded px-2 py-1 text-sm bg-white text-black dark:bg-white dark:text-black min-w-[100px]"
      >
        <option value="en">English</option>
        <option value="am">አማርኛ</option>
        <option value="om">Afaan Oromo</option>
      </select>
    </div>
  );
}

function FooterComponent() {
  const { t, language } = useLanguage();
  
  return (
    <footer className="mt-16 border-t bg-gradient-to-r from-slate-50 to-cyan-50 dark:from-slate-900 dark:to-slate-800">
      <div className="mx-auto max-w-7xl px-4 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <h3 className={`font-semibold mb-3 ${language === 'om' ? 'text-xs' : 'text-sm'}`}>Quick Links</h3>
          <ul className={`space-y-2 ${language === 'om' ? 'text-xs' : 'text-sm'}`}>
            <li><Link href="/" className={`inline-flex items-center rounded-full px-3 py-1 bg-white/70 hover:bg-white text-slate-900 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white/90 transition ${language === 'om' ? 'text-xs' : ''}`}>{t('home')}</Link></li>
            <li><Link href="/apply" className={`inline-flex items-center rounded-full px-3 py-1 bg-white/70 hover:bg-white text-slate-900 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white/90 transition ${language === 'om' ? 'text-xs' : ''}`}>{t('applyNow')}</Link></li>
            <li><a href="#how-heading" className={`inline-flex items-center rounded-full px-3 py-1 bg-white/70 hover:bg-white text-slate-900 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white/90 transition ${language === 'om' ? 'text-xs' : ''}`}>{t('howItWorks')}</a></li>
            <li><Link href="/announcements" className={`inline-flex items-center rounded-full px-3 py-1 bg-white/70 hover:bg-white text-slate-900 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white/90 transition ${language === 'om' ? 'text-xs' : ''}`}>{t('announcements')}</Link></li>
            <li><Link href="/faq" className={`inline-flex items-center rounded-full px-3 py-1 bg-white/70 hover:bg-white text-slate-900 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white/90 transition ${language === 'om' ? 'text-xs' : ''}`}>{t('faq')}</Link></li>
            <li><Link href="/login" className={`inline-flex items-center rounded-full px-3 py-1 bg-white/70 hover:bg-white text-slate-900 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white/90 transition ${language === 'om' ? 'text-xs' : ''}`}>{t('login')}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className={`font-semibold mb-3 ${language === 'om' ? 'text-xs' : 'text-sm'}`}>Institution Logins</h3>
          <ul className={`space-y-2 opacity-90 ${language === 'om' ? 'text-xs' : 'text-sm'}`}>
            <li>🎓 <Link href="/login" className={`inline-flex items-center rounded-full px-3 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 dark:bg-emerald-800 dark:hover:bg-emerald-700 dark:text-emerald-100 transition ${language === 'om' ? 'text-xs' : ''}`}>University Login</Link></li>
            <li>🛠️ <Link href={{ pathname: "/login", query: { email: "oromiasciencetechnology@gmail.com", password: "qwer1234" } }} className={`inline-flex items-center rounded-full px-3 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 dark:bg-emerald-800 dark:hover:bg-emerald-700 dark:text-emerald-100 transition ${language === 'om' ? 'text-xs' : ''}`}>Admin Login</Link></li>
          </ul>
          <p className={`mt-2 text-black/60 dark:text-white/60 ${language === 'om' ? 'text-xs' : 'text-xs'}`}>Private access — not for general students.</p>
        </div>
        <div className="sm:col-span-2 lg:col-span-1">
          <h3 className={`font-semibold mb-3 ${language === 'om' ? 'text-xs' : 'text-sm'}`}>{t('contact')}</h3>
          <ul className={`space-y-2 ${language === 'om' ? 'text-xs' : 'text-sm'}`}>
            <li>Oromia Science and Technology Authority</li>
            <li>Address: Finfinne, Ethiopia</li>
            <li>Phone: +251-91836-5217</li>
            <li>Email: oromiasciencetechnology@gmail.com</li>
          </ul>
          <div className={`mt-2 flex gap-2 ${language === 'om' ? 'text-xs' : 'text-sm'}`}>
            <a href="#" className={`inline-flex items-center rounded-full px-2 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 dark:bg-emerald-800 dark:hover:bg-emerald-700 dark:text-emerald-100 transition ${language === 'om' ? 'text-xs px-2' : 'px-3'}`} aria-label="Telegram">Telegram</a>
            <a href="#" className={`inline-flex items-center rounded-full px-2 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 dark:bg-emerald-800 dark:hover:bg-emerald-700 dark:text-emerald-100 transition ${language === 'om' ? 'text-xs px-2' : 'px-3'}`} aria-label="Facebook">Facebook</a>
            <a href="#" className={`inline-flex items-center rounded-full px-2 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 dark:bg-emerald-800 dark:hover:bg-emerald-700 dark:text-emerald-100 transition ${language === 'om' ? 'text-xs px-2' : 'px-3'}`} aria-label="LinkedIn">LinkedIn</a>
          </div>
        </div>
        <div className="lg:col-span-1">
          <h3 className={`font-semibold mb-3 ${language === 'om' ? 'text-xs' : 'text-sm'}`}>Legal</h3>
          <p className={`${language === 'om' ? 'text-xs leading-relaxed' : 'text-sm'}`}>{t('footerCopyright')}</p>
        </div>
      </div>
    </footer>
  );
}

function LayoutContent({ children }: { children: React.ReactNode }) {
  return (
    <>
      <HeaderComponent />
      {children}
      <FooterComponent />
    </>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`} suppressHydrationWarning={true}>
        <LanguageProvider>
          <LayoutContent>{children}</LayoutContent>
        </LanguageProvider>
      </body>
    </html>
  );
}
