'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';

export default function ActionBar() {
  const { language, setLanguage, t } = useLanguage();
  const [isVolunteerOpen, setIsVolunteerOpen] = useState(false);
  const [rate, setRate] = useState('1 USD = ₱ --');
  const [temp, setTemp] = useState('--°C');
  const [dateStr, setDateStr] = useState('--- --, ----');
  const [timeStr, setTimeStr] = useState('--:-- --');

  const updateClock = useCallback(() => {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    setDateStr(`${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`);
    let h = now.getHours();
    const m = now.getMinutes();
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    setTimeStr(`${h}:${m < 10 ? '0' + m : m} ${ampm}`);
  }, []);

  useEffect(() => {
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, [updateClock]);

  useEffect(() => {
    fetch('https://open.er-api.com/v6/latest/USD')
      .then((r) => r.json())
      .then((data) => {
        if (data?.rates?.PHP) setRate(`1 USD = ₱ ${data.rates.PHP.toFixed(2)}`);
      })
      .catch(() => {});

    fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=14.8197&longitude=120.9610&current_weather=true'
    )
      .then((r) => r.json())
      .then((data) => {
        if (data?.current_weather?.temperature != null) {
          setTemp(`${Math.round(data.current_weather.temperature)}°C`);
        }
      })
      .catch(() => {});
  }, []);

  // Close volunteer modal on Escape key
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isVolunteerOpen) {
        setIsVolunteerOpen(false);
      }
    },
    [isVolunteerOpen]
  );

  useEffect(() => {
    if (isVolunteerOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isVolunteerOpen, handleKeyDown]);

  return (
    <>
      <section
        className="w-full bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 text-[11px] sm:text-xs select-none border-b border-gray-200 dark:border-slate-800 py-1.5 transition-colors"
        role="region"
        aria-label="Civic Info and Action Bar"
      >
        <div className="container-site">
          {/* Mobile / Tablet Single-Row Sliding Banner (< lg) */}
          <div className="flex lg:hidden items-center gap-2">
            <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10px,black_calc(100%-16px),transparent)]">
              <div className="hotline-items-track">
                {[0, 1].map((copyIdx) => (
                  <div
                    key={copyIdx}
                    aria-hidden={copyIdx === 1}
                    className="inline-flex items-center gap-4 pr-6 shrink-0"
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <i className="bi bi-currency-exchange text-accent" aria-hidden="true" />
                      <span>{rate}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <i className="bi bi-thermometer-half text-accent" aria-hidden="true" />
                      <span>Santa Maria {temp}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <i className="bi bi-calendar3 text-accent" aria-hidden="true" />
                      <span>{dateStr}</span>
                      <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                        •
                      </span>
                      <i className="bi bi-clock text-accent" aria-hidden="true" />
                      <span>{timeStr}</span>
                      <span className="text-slate-500 dark:text-slate-400 font-normal">PHT</span>
                    </span>
                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                      •
                    </span>
                    <Link
                      href="/about"
                      tabIndex={copyIdx === 1 ? -1 : undefined}
                      className="text-slate-700 dark:text-slate-300 hover:text-primary dark:hover:text-blue-400 font-semibold transition-colors inline-flex items-center gap-1"
                    >
                      <i className="bi bi-info-circle-fill text-primary dark:text-blue-400 text-xs" aria-hidden="true" />
                      <span>{t('actionbar-about') || 'About'}</span>
                    </Link>
                    <button
                      type="button"
                      tabIndex={copyIdx === 1 ? -1 : undefined}
                      onClick={() => setIsVolunteerOpen(true)}
                      className="text-slate-700 dark:text-slate-300 hover:text-primary dark:hover:text-blue-400 font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{t('actionbar-join') || '🚀 Join Us'}</span>
                    </button>
                    <a
                      href="https://santamariabulacan.ph/"
                      target="_blank"
                      rel="noopener noreferrer"
                      tabIndex={copyIdx === 1 ? -1 : undefined}
                      className="text-slate-700 dark:text-slate-300 hover:text-primary dark:hover:text-blue-400 font-semibold transition-colors inline-flex items-center gap-1"
                    >
                      <span>{t('actionbar-city-site') || 'Official City website'}</span>
                      <i className="bi bi-box-arrow-up-right text-[10px] opacity-75" aria-hidden="true" />
                    </a>
                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                      •
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700 shrink-0"
              role="group"
              aria-label="Language selection"
            >
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition-all ${
                  language === 'en'
                    ? 'bg-[#f77f00] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
                aria-pressed={language === 'en'}
                aria-label="Switch language to English"
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('fil')}
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition-all ${
                  language === 'fil'
                    ? 'bg-[#f77f00] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
                aria-pressed={language === 'fil'}
                aria-label="Switch language to Filipino / Tagalog"
              >
                FIL
              </button>
            </div>
          </div>

          {/* Desktop Single-Row Static Layout (lg+) */}
          <div className="hidden lg:flex items-center justify-between gap-4">
            {/* Left Side: Live Telemetry (Exchange Rate, Weather, Manila Date & Time) */}
            <div
              className="flex items-center gap-4 text-slate-700 dark:text-slate-200"
              aria-live="polite"
              aria-atomic="false"
            >
              <div className="inline-flex items-center gap-1.5 font-medium" aria-label="Exchange rates">
                <i className="bi bi-currency-exchange text-accent" aria-hidden="true" />
                <span className="rate-display">{rate}</span>
              </div>
              <div className="inline-flex items-center gap-1.5 font-medium" aria-label="Current weather in Santa Maria">
                <i className="bi bi-thermometer-half text-accent" aria-hidden="true" />
                <span>Santa Maria {temp}</span>
              </div>
              <div className="inline-flex items-center gap-1.5 font-medium" aria-label="Philippine Date and Time">
                <i className="bi bi-calendar3 text-accent" aria-hidden="true" />
                <span>{dateStr}</span>
                <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                  •
                </span>
                <i className="bi bi-clock text-accent" aria-hidden="true" />
                <span>{timeStr}</span>
                <span className="text-slate-500 dark:text-slate-400 font-normal">PHT</span>
              </div>
            </div>

            {/* Right Side: Civic Links & Language Toggle */}
            <div className="flex items-center justify-end gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <Link
                  href="/about"
                  className="text-slate-700 dark:text-slate-300 hover:text-primary dark:hover:text-blue-400 font-semibold transition-colors focus:outline-none focus:ring-1 focus:ring-[#f77f00] rounded px-1.5 py-0.5 inline-flex items-center gap-1 whitespace-nowrap"
                  title="About BetterSantaMaria.org"
                >
                  <i className="bi bi-info-circle-fill text-primary dark:text-blue-400 text-xs" aria-hidden="true" />
                  <span>{t('actionbar-about') || 'About'}</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setIsVolunteerOpen(true)}
                  className="text-slate-700 dark:text-slate-300 hover:text-primary dark:hover:text-blue-400 font-semibold transition-colors focus:outline-none focus:ring-1 focus:ring-[#f77f00] rounded px-1.5 py-0.5 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  aria-haspopup="dialog"
                  aria-expanded={isVolunteerOpen}
                >
                  <span>{t('actionbar-join') || '🚀 Join Us'}</span>
                </button>

                <a
                  href="https://santamariabulacan.ph/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-700 dark:text-slate-300 hover:text-primary dark:hover:text-blue-400 font-semibold transition-colors focus:outline-none focus:ring-1 focus:ring-[#f77f00] rounded px-1.5 py-0.5 inline-flex items-center gap-1 whitespace-nowrap"
                  title="Official Government Website of Santa Maria, Bulacan"
                >
                  <span>{t('actionbar-city-site') || 'Official City website'}</span>
                  <i className="bi bi-box-arrow-up-right text-[10px] opacity-75" aria-hidden="true" />
                </a>
              </div>

              <div
                className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700 shrink-0"
                role="group"
                aria-label="Language selection"
              >
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-3 py-0.5 rounded-full text-xs font-semibold transition-all ${
                    language === 'en'
                      ? 'bg-[#f77f00] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  aria-pressed={language === 'en'}
                  aria-label="Switch language to English"
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('fil')}
                  className={`px-3 py-0.5 rounded-full text-xs font-semibold transition-all ${
                    language === 'fil'
                      ? 'bg-[#f77f00] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  aria-pressed={language === 'fil'}
                  aria-label="Switch language to Filipino / Tagalog"
                >
                  Filipino
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Volunteer / Join Us Modal */}
      {isVolunteerOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="volunteer-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsVolunteerOpen(false);
          }}
        >
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 sm:p-7 shadow-2xl relative text-site-text border border-gray-100 dark:border-slate-800 animate-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={() => setIsVolunteerOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
              aria-label="Close dialog"
            >
              <i className="bi bi-x-lg text-lg" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 dark:bg-blue-500/20 text-primary dark:text-blue-300">
                <i className="bi bi-heart-fill text-[#f77f00] text-xs" />
                Community & Open Source
              </span>
            </div>

            <h2 id="volunteer-modal-title" className="text-xl sm:text-2xl font-bold text-site-text mb-2">
              Help build BetterSantaMaria.org
            </h2>
            <p className="text-sm text-site-text-muted mb-5 leading-relaxed">
              BetterSantaMaria.org is a volunteer-led, open-source civic initiative. We are building a modern, transparent digital gateway to municipal services and public information for every resident of Santa Maria, Bulacan.
            </p>

            <div className="space-y-3 mb-6">
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-700/70 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-500/20 text-primary dark:text-blue-300 flex items-center justify-center shrink-0 mt-0.5">
                  <i className="bi bi-code-slash text-base" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-site-text">Software Developers</h3>
                  <p className="text-xs text-site-text-muted">Next.js 15, React, TypeScript, Tailwind CSS, accessibility, and offline PWA.</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-700/70 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0 mt-0.5">
                  <i className="bi bi-palette text-base" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-site-text">UI/UX & Graphic Designers</h3>
                  <p className="text-xs text-site-text-muted">Accessible interfaces, municipal identity, icons, and visual guides.</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-700/70 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                  <i className="bi bi-file-earmark-text text-base" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-site-text">Content & Civic Researchers</h3>
                  <p className="text-xs text-site-text-muted">Verifying citizen charter requirements, municipal ordinances, and local data.</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3">
              <a
                href="mailto:volunteer@bettersantamaria.org?subject=Volunteer%20for%20BetterSantaMaria.org"
                className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white font-semibold text-sm hover:bg-primary-dark transition-colors shadow-sm"
              >
                <i className="bi bi-envelope-heart-fill" />
                <span>Join as a Volunteer</span>
              </a>
              <button
                type="button"
                onClick={() => setIsVolunteerOpen(false)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-sm font-medium text-site-text-muted hover:text-site-text hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Re-export as HotlineBar for backwards compatibility
export { ActionBar as HotlineBar };
