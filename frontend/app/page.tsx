"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Toaster, toast } from 'react-hot-toast';
import { sendContactMessage } from "@/lib/api";
import { useLanguage } from "../lib/language-context";
import heroBg from "@/srs/image/image1.webp";

export default function Home() {
  const { t } = useLanguage();
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0
  });
  const [settings, setSettings] = useState({
    applications_open: true,
    application_deadline: '2025-09-30T23:59:59.999Z'
  });
  const [loading, setLoading] = useState(true);
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
        console.log('Fetching stats from:', `${apiBase}/applications/stats`);
        
        // Fetch stats and settings in parallel
        const [statsRes, settingsRes] = await Promise.all([
          fetch(`${apiBase}/applications/stats`, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            },
          }),
          fetch(`${apiBase}/settings`, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            },
          })
        ]);
        
        console.log('Stats response status:', statsRes.status);
        
        if (statsRes.ok) {
          const statsData = await statsRes.json();
          console.log('Home page stats data:', statsData);
          // Ensure we have valid numbers
          setStats({
            total: statsData.total || 0,
            pending: statsData.pending || 0,
            approved: statsData.approved || 0,
            rejected: statsData.rejected || 0
          });
        } else {
          console.error('Stats API failed:', statsRes.status, statsRes.statusText);
          const errorText = await statsRes.text();
          console.error('Error response:', errorText);
        }
        
        if (settingsRes.ok) {
          const settingsData = await settingsRes.json();
          setSettings(settingsData);
        } else {
          console.error('Settings API failed:', settingsRes.status);
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleContactChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setContactForm(prev => ({ ...prev, [id]: value }));
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await sendContactMessage(contactForm);
      toast.success('Message sent successfully!');
      setContactForm({ name: '', email: '', subject: '', message: '' });
    } catch (error: any) {
      toast.error(error.message || 'Failed to send message.');
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-12 sm:space-y-16">
      <Toaster position="top-center" reverseOrder={false} />
      {/* 1. Hero / Welcome Section */}
      <section id="hero" className="relative overflow-hidden rounded-2xl border shadow-2xl">
        <Image src={heroBg} alt="" fill priority className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-br from-black/50 via-black/30 to-black/60" />
        <div className="relative z-10 text-center px-6 py-16 sm:py-20">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
            {t('heroTitle')}
          </h1>
          <p className="text-lg sm:text-xl text-gray-200 mb-8 max-w-3xl mx-auto leading-relaxed">
            {t('heroSubtitle')}
          </p>
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center items-center">
            <a
              href="#apply"
              className="group inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-8 py-4 text-lg font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 w-full sm:w-auto"
            >
              <span>{t('getStarted')}</span>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </a>
            <a
              href="/track"
              className="inline-flex items-center justify-center rounded-xl border-2 border-white/30 backdrop-blur-sm text-white px-8 py-4 text-lg font-semibold hover:bg-white/10 transition-all duration-300 w-full sm:w-auto"
            >
              {t('trackApplication')}
            </a>
          </div>
        </div>
      </section>

      {/* 2. Application Status Highlights */}
      <section aria-labelledby="status-heading" className="space-y-8">
        <div className="text-center">
          <h2 id="status-heading" className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-3">{t('status')}</h2>
          <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">{t('applicationSubmitted')}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className={`group rounded-2xl border-2 p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 ${
            settings.applications_open 
              ? 'bg-gradient-to-br from-emerald-50 to-emerald-100/50 border-emerald-200 hover:border-emerald-300 dark:from-emerald-900/20 dark:to-emerald-800/10'
              : 'bg-gradient-to-br from-red-50 to-red-100/50 border-red-200 hover:border-red-300 dark:from-red-900/20 dark:to-red-800/10'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div className={`text-sm font-medium uppercase tracking-wide ${
                settings.applications_open 
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-red-700 dark:text-red-300'
              }`}>Applications</div>
              <div className={`text-3xl p-2 rounded-full ${
                settings.applications_open 
                  ? 'bg-emerald-100 dark:bg-emerald-800/50'
                  : 'bg-red-100 dark:bg-red-800/50'
              }`}>
                {settings.applications_open ? '✅' : '❌'}
              </div>
            </div>
            <div className={`text-2xl font-bold mb-2 ${
              settings.applications_open 
                ? 'text-emerald-900 dark:text-emerald-100'
                : 'text-red-900 dark:text-red-100'
            }`}>
              {loading ? '...' : (settings.applications_open ? t('open') : t('close'))}
            </div>
            <p className={`text-sm leading-relaxed ${
              settings.applications_open 
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-red-700 dark:text-red-300'
            }`}>
              {settings.applications_open ? t('applicationSubmitted') : 'Applications are currently closed'}
            </p>
          </div>

          <div className="group rounded-2xl border-2 p-6 bg-gradient-to-br from-blue-50 to-sky-100/50 border-blue-200 hover:border-blue-300 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 dark:from-blue-900/20 dark:to-sky-800/10">
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm font-medium uppercase tracking-wide text-blue-700 dark:text-blue-300">Deadline</div>
              <div className="text-3xl p-2 rounded-full bg-blue-100 dark:bg-blue-800/50">📅</div>
            </div>
            <div className="text-2xl font-bold text-blue-900 dark:text-blue-100 mb-2">
              {loading ? '...' : new Date(settings.application_deadline).toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'short', 
                day: 'numeric' 
              })}
            </div>
            <p className="text-sm text-blue-700 dark:text-blue-300 leading-relaxed">Submit before 11:59 PM EAT</p>
          </div>

          <div className="group rounded-2xl border-2 p-6 bg-gradient-to-br from-purple-50 to-violet-100/50 border-purple-200 hover:border-purple-300 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 dark:from-purple-900/20 dark:to-violet-800/10">
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">{t('applicationForm')}</div>
              <div className="text-3xl p-2 rounded-full bg-purple-100 dark:bg-purple-800/50">👩‍🎓</div>
            </div>
            <div className="text-2xl font-bold text-purple-900 dark:text-purple-100 mb-2">
              {loading ? '...' : stats.total.toLocaleString()}
            </div>
            <p className="text-sm text-emerald-700 dark:text-emerald-300 leading-relaxed">Students have applied</p>
            <p className="text-sm text-purple-700 dark:text-purple-300 leading-relaxed">Students have applied</p>
          </div>
        </div>
      </section>

      {/* 3. How It Works */}
      <section aria-labelledby="how-heading" className="space-y-8">
        <div className="text-center">
          <h2 id="how-heading" className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-3">{t('howItWorksTitle')}</h2>
          <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">{t('heroSubtitle')}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Step 1 */}
          <div className="group rounded-2xl border-2 p-6 text-center bg-white border-gray-200 hover:border-emerald-300 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 dark:bg-gray-800/50 dark:border-gray-700 dark:hover:border-emerald-500">
            <div className="text-5xl mb-4">📝</div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{t('step1Title')}</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">{t('step1Description')}</p>
          </div>
          {/* Step 2 */}
          <div className="group rounded-2xl border-2 p-6 text-center bg-white border-gray-200 hover:border-sky-300 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 dark:bg-gray-800/50 dark:border-gray-700 dark:hover:border-sky-500">
            <div className="text-5xl mb-4">📄</div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{t('step2Title')}</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">{t('step2Description')}</p>
          </div>
          {/* Step 3 */}
          <div className="group rounded-2xl border-2 p-6 text-center bg-white border-gray-200 hover:border-amber-300 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 dark:bg-gray-800/50 dark:border-gray-700 dark:hover:border-amber-500">
            <div className="text-5xl mb-4">✅</div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{t('step3Title')}</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">{t('step3Description')}</p>
          </div>
          {/* Step 4 */}
          <div className="group rounded-2xl border-2 p-6 text-center bg-white border-gray-200 hover:border-rose-300 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 dark:bg-gray-800/50 dark:border-gray-700 dark:hover:border-rose-500">
            <div className="text-5xl mb-4">🚀</div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{t('step4Title')}</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">{t('step4Description')}</p>
          </div>
        </div>
      </section>

      {/* 4. Announcements / Updates */}
      <section aria-labelledby="news-heading" className="space-y-8">
        <div className="text-center">
          <h2 id="news-heading" className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-3">{t('announcements')}</h2>
          <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">{t('welcomeMessage')}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link href="#" className="group block rounded-2xl border-2 border-gray-200 dark:border-gray-700 p-6 bg-white dark:bg-gray-800/50 hover:border-amber-400 dark:hover:border-amber-500 hover:shadow-lg transition-all duration-300">
            <div className="flex items-start gap-4">
              <div className="text-2xl p-2 bg-amber-100 dark:bg-amber-800/50 rounded-lg">📢</div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400">Internship deadline extended to Sept 30</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">More time to prepare your documents and submit your application.</p>
                <time className="block mt-2 text-xs text-gray-500 dark:text-gray-500">Posted: Aug 14, 2025</time>
              </div>
            </div>
          </Link>
          <Link href="#" className="group block rounded-2xl border-2 border-gray-200 dark:border-gray-700 p-6 bg-white dark:bg-gray-800/50 hover:border-fuchsia-400 dark:hover:border-fuchsia-500 hover:shadow-lg transition-all duration-300">
            <div className="flex items-start gap-4">
              <div className="text-2xl p-2 bg-fuchsia-100 dark:bg-fuchsia-800/50 rounded-lg">🏢</div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-fuchsia-600 dark:group-hover:text-fuchsia-400">New host companies added</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Explore opportunities across technology and research sectors.</p>
                <time className="block mt-2 text-xs text-gray-500 dark:text-gray-500">Posted: Aug 1, 2025</time>
              </div>
            </div>
          </Link>
        </div>
        <div className="text-center">
          <Link href="/announcements" className="text-sm font-semibold text-emerald-600 hover:text-emerald-500 dark:text-emerald-400 dark:hover:text-emerald-300">View all announcements →</Link>
        </div>
      </section>

      {/* 5. Location & Contact Info */}
      <section aria-labelledby="contact-heading" className="space-y-8">
        <div className="text-center">
          <h2 id="contact-heading" className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-3">Get In Touch</h2>
          <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">We are here to help. Reach out to us with any questions or drop us a message.</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Contact Info & Map */}
          <div className="space-y-6">
            <div className="rounded-2xl border-2 border-gray-200 dark:border-gray-700 p-6 bg-white dark:bg-gray-800/50 space-y-4">
              <div className="flex items-start gap-4">
                <div className="text-xl p-2 bg-emerald-100 dark:bg-emerald-800/50 rounded-lg text-emerald-600 dark:text-emerald-300">📍</div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">Address</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Oromia S&T Office, Finfinne (Addis Ababa)</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="text-xl p-2 bg-emerald-100 dark:bg-emerald-800/50 rounded-lg text-emerald-600 dark:text-emerald-300">✉️</div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">Email</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">info@osto.gov.et</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="text-xl p-2 bg-emerald-100 dark:bg-emerald-800/50 rounded-lg text-emerald-600 dark:text-emerald-300">📞</div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">Phone</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">+251-11-000-0000</p>
                </div>
              </div>
            </div>
            <div className="rounded-2xl overflow-hidden border-2 border-gray-200 dark:border-gray-700 shadow-lg">
              <iframe
                title="Oromia S&T Authority Location"
                src="https://www.google.com/maps?q=Oromia+Science+and+Technology+Authority,+Nifas+Silk-Lafto,+Addis+Ababa&output=embed"
                className="w-full h-64 border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          {/* Contact Form */}
          <div className="rounded-2xl border-2 border-gray-200 dark:border-gray-700 p-6 bg-white dark:bg-gray-800/50 space-y-4">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Send us a message</h3>
            <form onSubmit={handleContactSubmit} className="space-y-4">
              <div>
                <label htmlFor="name" className="sr-only">Name</label>
                <input required type="text" id="name" placeholder="Your Name" value={contactForm.name} onChange={handleContactChange} className="w-full rounded-lg border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 p-3 text-sm" />
              </div>
              <div>
                <label htmlFor="email" className="sr-only">Email</label>
                <input required type="email" id="email" placeholder="Your Email" value={contactForm.email} onChange={handleContactChange} className="w-full rounded-lg border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 p-3 text-sm" />
              </div>
              <div>
                <label htmlFor="subject" className="sr-only">Subject</label>
                <input required type="text" id="subject" placeholder="Subject" value={contactForm.subject} onChange={handleContactChange} className="w-full rounded-lg border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 p-3 text-sm" />
              </div>
              <div>
                <label htmlFor="message" className="sr-only">Message</label>
                <textarea required id="message" placeholder="Your Message" rows={5} value={contactForm.message} onChange={handleContactChange} className="w-full rounded-lg border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 p-3 text-sm"></textarea>
              </div>
              <button type="submit" disabled={isSubmitting} className="w-full rounded-lg bg-emerald-600 px-5 py-3 text-white font-semibold shadow-md hover:bg-emerald-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed">
                {isSubmitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 6. Enhanced FAQ Section */}
      <section aria-labelledby="faq-heading" className="space-y-8">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-full border border-blue-200 dark:border-blue-800">
            <span className="text-2xl">❓</span>
            <span className="text-sm font-medium text-blue-700 dark:text-blue-300">Quick Help</span>
          </div>
          <h2 id="faq-heading" className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">Frequently Asked Questions</h2>
          <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">Find quick answers to common questions about the internship program.</p>
        </div>
        
        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {/* Quick Stats */}
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-2xl p-6 border border-emerald-200 dark:border-emerald-800">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-emerald-100 dark:bg-emerald-800/50 rounded-lg">
                  <span className="text-2xl">🎯</span>
                </div>
                <h3 className="font-bold text-emerald-900 dark:text-emerald-100">Most Asked</h3>
              </div>
              <p className="text-sm text-emerald-700 dark:text-emerald-300">Application requirements and approval process</p>
            </div>
            
            <div className="bg-gradient-to-br from-blue-50 to-sky-50 dark:from-blue-900/20 dark:to-sky-900/20 rounded-2xl p-6 border border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-800/50 rounded-lg">
                  <span className="text-2xl">⚡</span>
                </div>
                <h3 className="font-bold text-blue-900 dark:text-blue-100">Quick Response</h3>
              </div>
              <p className="text-sm text-blue-700 dark:text-blue-300">Get answers in seconds, not hours</p>
            </div>
          </div>
          
          <div className="space-y-4">
            <details className="group rounded-2xl border-2 border-gray-200 dark:border-gray-700 p-6 bg-gradient-to-r from-white to-gray-50/50 dark:from-gray-800/50 dark:to-gray-900/50 hover:shadow-lg transition-all duration-300 [&_summary::-webkit-details-marker]:hidden" open>
              <summary className="flex items-center justify-between cursor-pointer group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-100 dark:bg-emerald-800/50 rounded-lg group-hover:bg-emerald-200 dark:group-hover:bg-emerald-700/50 transition-colors">
                    <span className="text-lg">👥</span>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Who can apply for an internship?</h3>
                </div>
                <div className="relative h-6 w-6 shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 h-6 w-6 opacity-100 group-open:opacity-0 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9" /></svg>
                  <svg xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 h-6 w-6 opacity-0 group-open:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 12H9" /></svg>
                </div>
              </summary>
              <div className="mt-4 pl-14">
                <p className="leading-relaxed text-gray-700 dark:text-gray-300">Undergraduate and postgraduate students enrolled at recognized universities in Ethiopia are eligible, subject to program-specific criteria set by OSTA.</p>
                <div className="mt-3 flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
                  <span className="inline-block w-2 h-2 bg-emerald-500 rounded-full"></span>
                  <span>Most popular question</span>
                </div>
              </div>
            </details>
            
            <details className="group rounded-2xl border-2 border-gray-200 dark:border-gray-700 p-6 bg-gradient-to-r from-white to-gray-50/50 dark:from-gray-800/50 dark:to-gray-900/50 hover:shadow-lg transition-all duration-300 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between cursor-pointer group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 dark:bg-blue-800/50 rounded-lg group-hover:bg-blue-200 dark:group-hover:bg-blue-700/50 transition-colors">
                    <span className="text-lg">📄</span>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">What documents are required?</h3>
                </div>
                <div className="relative h-6 w-6 shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 h-6 w-6 opacity-100 group-open:opacity-0 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9" /></svg>
                  <svg xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 h-6 w-6 opacity-0 group-open:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 12H9" /></svg>
                </div>
              </summary>
              <div className="mt-4 pl-14">
                <p className="leading-relaxed text-gray-700 dark:text-gray-300 mb-3">At minimum: Student ID and University Letter. A CV (PDF) is optional. Check the Apply page for accepted formats and size limits.</p>
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 border border-blue-200 dark:border-blue-800">
                  <div className="text-sm text-blue-700 dark:text-blue-300">
                    <strong>Accepted formats:</strong> PDF, JPG, PNG (up to 10MB each)
                  </div>
                </div>
              </div>
            </details>
            
            <details className="group rounded-2xl border-2 border-gray-200 dark:border-gray-700 p-6 bg-gradient-to-r from-white to-gray-50/50 dark:from-gray-800/50 dark:to-gray-900/50 hover:shadow-lg transition-all duration-300 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between cursor-pointer group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-100 dark:bg-purple-800/50 rounded-lg group-hover:bg-purple-200 dark:group-hover:bg-purple-700/50 transition-colors">
                    <span className="text-lg">⏱️</span>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">How long does approval take?</h3>
                </div>
                <div className="relative h-6 w-6 shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 h-6 w-6 opacity-100 group-open:opacity-0 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9" /></svg>
                  <svg xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 h-6 w-6 opacity-0 group-open:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 12H9" /></svg>
                </div>
              </summary>
              <div className="mt-4 pl-14">
                <p className="leading-relaxed text-gray-700 dark:text-gray-300 mb-3">Reviews are conducted by your university and OSTA. Timing varies, but updates are visible in your dashboard.</p>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400">
                    <div className="w-3 h-3 bg-orange-500 rounded-full animate-pulse"></div>
                    <span>University Review: 3-7 days</span>
                  </div>
                  <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                    <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                    <span>OSTA Review: 5-10 days</span>
                  </div>
                </div>
              </div>
            </details>
          </div>
          
          <div className="mt-8 text-center">
            <Link href="/faq" className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold rounded-xl hover:shadow-lg transform hover:scale-105 transition-all duration-300">
              <span>View All FAQs</span>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* 7. Call to Action (Bottom Banner) */}
      <section id="apply" className="relative overflow-hidden rounded-xl border bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-cyan-50 to-blue-50 dark:from-slate-900 dark:to-slate-800">
        <div className="relative z-10 px-6 py-10 sm:px-12 sm:py-12 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Ready to start your internship journey?</h2>
          <p className="mt-2 text-sm sm:text-base text-black/70 dark:text-white/70">Create your account and submit your application today.</p>
          <div className="mt-6">
            <Link href="/apply" className="inline-flex items-center justify-center rounded-md bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-6 py-3 text-base font-semibold shadow hover:opacity-90">Apply Now →</Link>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-0 opacity-20">
          <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400" preserveAspectRatio="none">
            <defs>
              <linearGradient id="g2" x1="1" y1="0" x2="0" y2="1">
                <stop stopColor="#3b82f6" offset="0%" />
                <stop stopColor="#06b6d4" offset="100%" />
              </linearGradient>
            </defs>
            <circle cx="120" cy="300" r="80" fill="url(#g2)" />
            <circle cx="650" cy="80" r="60" fill="url(#g2)" />
          </svg>
        </div>
      </section>
    </main>
  );
}
