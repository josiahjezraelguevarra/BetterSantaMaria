'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';
import SurveyDashboard from '@/components/survey/SurveyDashboard';
import SurveyForm from '@/components/survey/SurveyForm';

export default function SurveyPage() {
  const { language } = useLanguage();
  const isFil = language === 'fil';

  const [activeTab, setActiveTab] = useState<'form' | 'results'>('form');
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="min-h-screen bg-bg-alt text-site-text pb-16">
      {/* Breadcrumb */}
      <div className="no-print container-site pt-2">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">{isFil ? 'Tahanan' : 'Home'}</Link>
          <span>/</span>
          <span aria-current="page">{isFil ? 'Sarbey ng Mamamayan' : 'Citizen Survey'}</span>
        </nav>
      </div>

      {/* Hero Header */}
      <section className="no-print page-header">
        <div className="container-site max-w-5xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="page-header-content">
              <span className="page-header-badge">
                <i className="bi bi-incognito text-accent" />
                <span>{isFil ? '100% Anonymous • Bukas sa Lahat' : '100% Anonymous • Public Accountability'}</span>
              </span>
              <h1>{isFil ? 'Sarbey at Pulso ng Mamamayan' : 'Citizen Satisfaction & Priority Survey'}</h1>
              <p className="page-header-desc">
                {isFil
                  ? 'Iparating sa Pamahalaang Bayan ng Santa Maria kung aling serbisyo ang maayos, saan ka nadidismaya, at ano ang dapat unahing solusyon.'
                  : 'Tell the Municipality of Santa Maria how satisfied you are with local services, express your frustrations, and help set LGU action priorities.'}
              </p>
            </div>

            {/* Dual Mode Switcher */}
            <div
              className="inline-flex items-center p-1 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 shrink-0 self-start md:self-auto"
              role="tablist"
              aria-label="Survey views"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'form'}
                onClick={() => setActiveTab('form')}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer inline-flex items-center gap-2 ${
                  activeTab === 'form'
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                <i className="bi bi-pencil-square" />
                <span>{isFil ? 'Sagutan ang Sarbey' : 'Take Survey'}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'results'}
                onClick={() => {
                  setActiveTab('results');
                  setRefreshKey((k) => k + 1);
                }}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer inline-flex items-center gap-2 ${
                  activeTab === 'results'
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                <i className="bi bi-bar-chart-fill" />
                <span>{isFil ? 'Live Results & Report' : 'Live Results & LGU Report'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="container-site max-w-5xl pt-7 space-y-6">
        {activeTab === 'form' ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="bg-white dark:bg-slate-900 rounded-xl p-3.5 border border-gray-200/80 dark:border-slate-700/80 flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <i className="bi bi-shield-lock-fill" />
                </span>
                <div className="text-xs">
                  <div className="font-bold text-site-text">
                    {isFil ? 'Walang Personal na Datos' : 'Strictly Anonymous'}
                  </div>
                  <div className="text-site-text-muted">
                    {isFil ? 'Walang pangalan, email, o IP record.' : 'Zero names, emails, or raw IPs stored.'}
                  </div>
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-xl p-3.5 border border-gray-200/80 dark:border-slate-700/80 flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-500/15 text-primary dark:text-blue-400 flex items-center justify-center shrink-0">
                  <i className="bi bi-stopwatch-fill" />
                </span>
                <div className="text-xs">
                  <div className="font-bold text-site-text">
                    {isFil ? '2 Minuto Lang' : 'Takes ~2 Minutes'}
                  </div>
                  <div className="text-site-text-muted">
                    {isFil ? '4 simpleng hakbang na sarbey.' : '4 quick guided civic pulse steps.'}
                  </div>
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-xl p-3.5 border border-gray-200/80 dark:border-slate-700/80 flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <i className="bi bi-graph-up-arrow" />
                </span>
                <div className="text-xs">
                  <div className="font-bold text-site-text">
                    {isFil ? 'Direktang Pulso sa LGU' : 'Public LGU Scorecard'}
                  </div>
                  <div className="text-site-text-muted">
                    {isFil ? 'Kita agad ang prayoridad ng komunidad.' : 'Live charts & printable municipal summary.'}
                  </div>
                </div>
              </div>
            </div>

            <SurveyForm
              onSubmitted={() => {
                setActiveTab('results');
                setRefreshKey((k) => k + 1);
              }}
            />
          </>
        ) : (
          <SurveyDashboard
            refreshKey={refreshKey}
            onTakeSurvey={() => setActiveTab('form')}
          />
        )}
      </div>
    </div>
  );
}
