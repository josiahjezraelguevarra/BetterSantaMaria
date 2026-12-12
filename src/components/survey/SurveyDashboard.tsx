'use client';

import { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  SURVEY_EMOJIS,
  SURVEY_FREQUENCIES,
  SURVEY_FRUSTRATIONS,
  SURVEY_PRIORITIES,
  SURVEY_SECTORS,
  type SurveySummaryResponse,
} from '@/types/survey';

interface SurveyDashboardProps {
  onTakeSurvey: () => void;
  refreshKey: number;
}

const API_BASE = process.env.NEXT_PUBLIC_SURVEY_API_BASE || '';

function scoreEmoji(avg: number): string {
  if (avg >= 4.5) return '😍';
  if (avg >= 3.5) return '🙂';
  if (avg >= 2.5) return '😐';
  if (avg >= 1.5) return '😞';
  if (avg > 0) return '😡';
  return '—';
}

function scoreBarClass(avg: number): string {
  if (avg >= 3.5) return 'bg-emerald-500';
  if (avg >= 2.5) return 'bg-amber-500';
  return 'bg-rose-500';
}

function escapeClientCsv(val: unknown): string {
  const str = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Public live civic pulse dashboard and printable LGU executive summary. */
export default function SurveyDashboard({ onTakeSurvey, refreshKey }: SurveyDashboardProps) {
  const { language } = useLanguage();
  const isFil = language === 'fil';

  const [summary, setSummary] = useState<SurveySummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/survey/summary`, { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as SurveySummaryResponse;
      setSummary(data);
    } catch {
      setError(
        isFil
          ? 'Hindi makuha ang live survey data sa ngayon. Tiyaking tumatakbo ang Cloudflare Worker API.'
          : 'Unable to load live survey metrics right now. Make sure the Cloudflare Worker API is running.'
      );
    } finally {
      setLoading(false);
    }
  }, [isFil]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary, refreshKey]);

  const handleDownloadAggregateCsv = () => {
    if (!summary) return;
    const rows: string[][] = [
      ['Metric', 'Item', 'Value', 'Extra'],
      ['Summary', 'Total Anonymous Responses', String(summary.totalResponses), ''],
      ['Summary', 'Overall Satisfaction Avg (1-5)', String(summary.overallAverage), ''],
    ];
    for (const sec of summary.sectorAverages) {
      const meta = SURVEY_SECTORS.find((s) => s.id === sec.id);
      rows.push(['Sector Avg', meta?.label.en || sec.id, String(sec.average), 'out of 5']);
    }
    for (const pr of summary.priorityBreakdown) {
      const meta = SURVEY_PRIORITIES.find((p) => p.id === pr.id);
      rows.push(['Priority Focus', meta?.label.en || pr.id, String(pr.count), `${pr.sharePct}%`]);
    }
    for (const fr of summary.frustrationBreakdown) {
      const meta = SURVEY_FRUSTRATIONS.find((f) => f.id === fr.id);
      rows.push(['Frustration', meta?.label.en || fr.id, String(fr.count), `${fr.sharePct}%`]);
    }
    for (const br of summary.barangayBreakdown) {
      rows.push(['Barangay Breakdown', br.name, String(br.count), `Avg ${br.avgOverall}/5`]);
    }
    const csv = rows.map((r) => r.map(escapeClientCsv).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'santa-maria-civic-pulse-summary.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadAggregateJson = () => {
    if (!summary) return;
    const blob = new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'santa-maria-civic-pulse-summary.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse" role="status" aria-label="Loading live results">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-gray-200/80 dark:border-slate-800 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-red-50 dark:bg-red-950/40 text-danger flex items-center justify-center text-2xl">
          <i className="bi bi-cloud-slash-fill" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-site-text">
            {isFil ? 'Hindi Ma-load ang Dashboard' : 'Dashboard Temporarily Unavailable'}
          </h3>
          <p className="text-sm text-site-text-muted max-w-md mx-auto">{error}</p>
        </div>
        <button
          type="button"
          onClick={loadSummary}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-dark text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <i className="bi bi-arrow-clockwise" />
          <span>{isFil ? 'Subukan Muli' : 'Retry'}</span>
        </button>
      </div>
    );
  }

  if (!summary || summary.totalResponses === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 sm:p-10 border border-gray-200/80 dark:border-slate-800 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 dark:bg-blue-500/15 text-primary dark:text-blue-400 flex items-center justify-center text-2xl">
          <i className="bi bi-megaphone-fill" />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h3 className="text-xl font-bold text-site-text">
            {isFil ? 'Wala Pang Nakatalang Sagot' : 'No Citizen Responses Yet'}
          </h3>
          <p className="text-sm text-site-text-muted">
            {isFil
              ? 'Maging una sa pagbabahagi ng iyong saloobin upang marinig ng Pamahalaang Bayan ang pangangailangan ng komunidad.'
              : 'Be the first resident of Santa Maria to share anonymous feedback and set local priorities.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onTakeSurvey}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-dark text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer"
        >
          <i className="bi bi-pencil-square" />
          <span>{isFil ? 'Sagutan ang Sarbey Ngayon' : 'Take the 2-Min Survey'}</span>
        </button>
      </div>
    );
  }

  const topPriority = summary.priorityBreakdown[0];
  const topPriorityLabel = topPriority
    ? SURVEY_PRIORITIES.find((p) => p.id === topPriority.id)?.label[isFil ? 'fil' : 'en']
    : '—';

  const topFrustration = summary.frustrationBreakdown[0];
  const topFrustrationLabel = topFrustration
    ? SURVEY_FRUSTRATIONS.find((f) => f.id === topFrustration.id)?.label[isFil ? 'fil' : 'en']
    : '—';

  const lowestSector = [...summary.sectorAverages].sort((a, b) => a.average - b.average)[0];
  const lowestSectorMeta = lowestSector
    ? SURVEY_SECTORS.find((s) => s.id === lowestSector.id)
    : undefined;

  return (
    <div className="space-y-6">
      {/* Print-Only Header for Official LGU Briefings */}
      <div className="hidden print:block border-b-2 border-gray-800 pb-3 mb-4">
        <h2 className="text-xl font-bold text-black">
          Municipality of Santa Maria, Bulacan — Citizen Satisfaction &amp; Priority Report
        </h2>
        <p className="text-xs text-gray-600">
          Generated via BetterSantaMaria.org • Total Anonymous Responses: {summary.totalResponses}
        </p>
      </div>

      {/* Report Action Bar */}
      <div className="no-print bg-white dark:bg-slate-900 rounded-2xl p-4 border border-gray-200/80 dark:border-slate-700/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-site-text-muted">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
            <i className="bi bi-broadcast" />
            <span>{isFil ? 'Live Anonymous Data' : 'Live Anonymous Pulse'}</span>
          </span>
          {summary.lastUpdated && (
            <span>
              {isFil ? 'Huling sagot:' : 'Latest response:'} {summary.lastUpdated.slice(0, 10)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadSummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-site-text cursor-pointer"
          >
            <i className="bi bi-arrow-clockwise" />
            <span>{isFil ? 'I-refresh' : 'Refresh'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-site-text cursor-pointer"
          >
            <i className="bi bi-printer-fill" />
            <span>{isFil ? 'I-print / PDF' : 'Print LGU Report'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadAggregateCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-dark text-white text-xs font-semibold cursor-pointer"
          >
            <i className="bi bi-filetype-csv" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadAggregateJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-primary/30 bg-primary/10 dark:bg-blue-500/15 text-primary dark:text-blue-300 hover:bg-primary/15 text-xs font-semibold cursor-pointer"
          >
            <i className="bi bi-filetype-json" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-gray-200/80 dark:border-slate-700/80 shadow-xs">
          <div className="text-xs font-semibold text-site-text-muted uppercase tracking-wider">
            {isFil ? 'Kabuuang Sagot' : 'Anonymous Responses'}
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-site-text mt-1 tabular-nums">
            {summary.totalResponses.toLocaleString()}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
            {isFil ? '100% Anonymous • Zero PII' : '100% Anonymous • Zero PII'}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-gray-200/80 dark:border-slate-700/80 shadow-xs">
          <div className="text-xs font-semibold text-site-text-muted uppercase tracking-wider">
            {isFil ? 'Pangkalahatang Marka' : 'Overall Satisfaction'}
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-site-text mt-1 flex items-center gap-2 tabular-nums">
            <span>{scoreEmoji(summary.overallAverage)}</span>
            <span>{summary.overallAverage.toFixed(2)}</span>
            <span className="text-sm font-medium text-site-text-muted">/ 5.0</span>
          </div>
          <div className="text-[11px] text-site-text-muted mt-1">
            {isFil ? 'Mula sa 5-emoji rating scale' : 'Across 5-point emoji scale'}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-gray-200/80 dark:border-slate-700/80 shadow-xs">
          <div className="text-xs font-semibold text-site-text-muted uppercase tracking-wider">
            {isFil ? '#1 Prayoridad ng Bayan' : '#1 Citizen Priority'}
          </div>
          <div className="text-sm sm:text-base font-bold text-primary dark:text-blue-400 mt-1.5 leading-snug line-clamp-2">
            {topPriorityLabel}
          </div>
          {topPriority && (
            <div className="text-[11px] text-site-text-muted mt-1">
              {topPriority.sharePct}% {isFil ? 'ang pumili nito' : 'selected this'}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-gray-200/80 dark:border-slate-700/80 shadow-xs">
          <div className="text-xs font-semibold text-site-text-muted uppercase tracking-wider">
            {isFil ? 'Sektor na Kailangang Tutukan' : 'Most Urgent Sector'}
          </div>
          <div className="text-sm sm:text-base font-bold text-rose-600 dark:text-rose-400 mt-1.5 leading-snug">
            {lowestSectorMeta?.label[isFil ? 'fil' : 'en'] || '—'}
          </div>
          {lowestSector && (
            <div className="text-[11px] text-site-text-muted mt-1">
              {scoreEmoji(lowestSector.average)} {lowestSector.average.toFixed(2)} / 5.0 avg
            </div>
          )}
        </div>
      </div>

      {/* 6-Sector Satisfaction Scorecard + Overall Emoji Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-gray-200/80 dark:border-slate-700/80 shadow-xs space-y-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-site-text">
              {isFil ? 'Marka ng Kasiyahan Bawat Sektor' : 'Satisfaction Scorecard by Municipal Sector'}
            </h3>
            <p className="text-xs text-site-text-muted">
              {isFil
                ? 'Mga pangunahing serbisyong dapat tutukan batay sa karanasan ng mamamayan.'
                : 'Lower scores highlight sectors needing immediate LGU operational fixes.'}
            </p>
          </div>
          <div className="space-y-3.5">
            {summary.sectorAverages.map((sec) => {
              const meta = SURVEY_SECTORS.find((s) => s.id === sec.id);
              const pct = Math.min(100, Math.round((sec.average / 5) * 100));
              return (
                <div key={sec.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-semibold text-site-text flex items-center gap-2">
                      <i className={`bi ${meta?.icon || 'bi-circle'} text-primary dark:text-blue-400`} />
                      <span>{meta?.label[isFil ? 'fil' : 'en'] || sec.id}</span>
                    </span>
                    <span className="font-bold tabular-nums text-site-text flex items-center gap-1.5">
                      <span>{scoreEmoji(sec.average)}</span>
                      <span>{sec.average.toFixed(2)} / 5</span>
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${scoreBarClass(sec.average)}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-gray-200/80 dark:border-slate-700/80 shadow-xs space-y-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-site-text">
              {isFil ? 'Distribusyon ng Emoji Rating' : 'Overall Emoji Breakdown'}
            </h3>
            <p className="text-xs text-site-text-muted">
              {isFil ? 'Kabuuang pulso ng kasiyahan ng mamamayan' : 'Overall resident sentiment distribution'}
            </p>
          </div>
          <div className="space-y-2.5">
            {[...SURVEY_EMOJIS].reverse().map((em) => {
              const bucket = summary.ratingDistribution.find((d) => d.rating === em.value);
              const count = bucket?.count || 0;
              const pct = summary.totalResponses > 0 ? Math.round((count / summary.totalResponses) * 100) : 0;
              return (
                <div key={em.value} className="flex items-center gap-2.5 text-xs">
                  <span className="text-lg w-6 text-center">{em.emoji}</span>
                  <span className="w-24 truncate font-medium text-site-text">
                    {isFil ? em.label.fil : em.label.en}
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-12 text-right font-semibold tabular-nums text-site-text-muted">
                    {pct}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top Priorities & Top Frustrations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-gray-200/80 dark:border-slate-700/80 shadow-xs space-y-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-site-text">
              {isFil ? 'Mga Prayoridad na Solusyon (Top Priorities)' : 'Where Residents Want LGU Focus'}
            </h3>
            <p className="text-xs text-site-text-muted">
              {isFil
                ? 'Porsyento ng mga respondent na pumili sa bawat pokus (hanggang 3 bawat tao).'
                : 'Share of respondents selecting each issue in their Top 3 priorities.'}
            </p>
          </div>
          <div className="space-y-3">
            {summary.priorityBreakdown.map((item) => {
              const meta = SURVEY_PRIORITIES.find((p) => p.id === item.id);
              return (
                <div key={item.id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-site-text flex items-center gap-1.5">
                      <i className={`bi ${meta?.icon || 'bi-flag'} text-primary dark:text-blue-400`} />
                      <span>{meta?.label[isFil ? 'fil' : 'en'] || item.id}</span>
                    </span>
                    <span className="font-bold tabular-nums text-site-text-muted">
                      {item.count} ({item.sharePct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${item.sharePct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-gray-200/80 dark:border-slate-700/80 shadow-xs space-y-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-site-text">
              {isFil ? 'Mga Pangunahing Pagkadismaya ng Mamamayan' : 'Reported Citizen Frustrations'}
            </h3>
            <p className="text-xs text-site-text-muted">
              {isFil
                ? `Nangungunang reklamo: ${topFrustrationLabel}`
                : `Top pain point reported: ${topFrustrationLabel}`}
            </p>
          </div>
          <div className="space-y-3">
            {summary.frustrationBreakdown.map((item) => {
              const meta = SURVEY_FRUSTRATIONS.find((f) => f.id === item.id);
              return (
                <div key={item.id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-site-text truncate">
                      {meta?.label[isFil ? 'fil' : 'en'] || item.id}
                    </span>
                    <span className="font-bold tabular-nums text-site-text-muted shrink-0">
                      {item.count} ({item.sharePct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        item.id === 'none_satisfied' ? 'bg-emerald-500' : 'bg-accent'
                      }`}
                      style={{ width: `${item.sharePct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Frequency Mix + K-Anonymized Barangay Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-gray-200/80 dark:border-slate-700/80 shadow-xs space-y-3">
          <h3 className="text-base font-bold text-site-text">
            {isFil ? 'Dalas ng Paggamit ng Serbisyo' : 'Service Usage Frequency'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {summary.frequencyBreakdown.map((fr) => {
              const meta = SURVEY_FREQUENCIES.find((f) => f.id === fr.id);
              return (
                <div
                  key={fr.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200/70 dark:border-slate-700/70 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-semibold text-site-text">
                    {meta?.label[isFil ? 'fil' : 'en'] || fr.id}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-primary/10 dark:bg-blue-500/20 text-primary dark:text-blue-300 tabular-nums">
                    {fr.sharePct}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-gray-200/80 dark:border-slate-700/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-site-text">
              {isFil ? 'Katugunan Bawat Barangay' : 'Barangay Pulse Breakdown'}
            </h3>
            <span className="text-[11px] text-site-text-muted">k ≥ 3 privacy rule</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-slate-700 text-site-text-muted uppercase">
                  <th className="py-2 pr-3">Barangay</th>
                  <th className="py-2 px-3 text-right">{isFil ? 'Bilang' : 'Responses'}</th>
                  <th className="py-2 pl-3 text-right">{isFil ? 'Marka' : 'Avg Rating'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {summary.barangayBreakdown.map((row) => (
                  <tr key={row.slug}>
                    <td className="py-2 pr-3 font-semibold text-site-text">{row.name}</td>
                    <td className="py-2 px-3 text-right tabular-nums text-site-text-muted">
                      {row.count}
                    </td>
                    <td className="py-2 pl-3 text-right font-bold tabular-nums text-site-text">
                      {scoreEmoji(row.avgOverall)} {row.avgOverall.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Moderator-Approved Anonymous Community Voices */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-gray-200/80 dark:border-slate-700/80 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-site-text">
              {isFil ? 'Mga Boses ng Komunidad (Moderation-Reviewed)' : 'Verified Community Voices'}
            </h3>
            <p className="text-xs text-site-text-muted">
              {isFil
                ? 'Ang mga nakasulat na puna ay dumadaan sa review upang matiyak na walang personal na detalye ang maisasapubliko.'
                : 'Written comments remain private in the moderation queue until reviewed to protect respondent anonymity.'}
            </p>
          </div>
        </div>

        {summary.approvedComments.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {summary.approvedComments.map((c) => {
              const frust = SURVEY_FRUSTRATIONS.find((f) => f.id === c.topFrustration);
              return (
                <blockquote
                  key={c.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200/70 dark:border-slate-700/70 space-y-2 m-0"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-primary dark:text-blue-400">
                      {c.barangayName ? `Brgy. ${c.barangayName}` : isFil ? 'Mamamayan ng Santa Maria' : 'Santa Maria Resident'}
                    </span>
                    <span className="text-site-text-muted">
                      {scoreEmoji(c.overallRating)} {c.overallRating}/5
                    </span>
                  </div>
                  <p className="text-sm text-site-text leading-relaxed">&ldquo;{c.comment}&rdquo;</p>
                  <div className="text-[11px] text-site-text-muted">
                    {frust?.label[isFil ? 'fil' : 'en']} • {c.createdAt.slice(0, 10)}
                  </div>
                </blockquote>
              );
            })}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-gray-200 dark:border-slate-700 text-xs text-site-text-muted text-center">
            {isFil
              ? 'Wala pang pampublikong komentong naaprubahan sa ngayon; lahat ng marka at prayoridad sa itaas ay live nang makikita.'
              : 'No moderated written comments are published yet; all aggregate satisfaction scores, priorities, and frustrations above reflect live responses.'}
          </div>
        )}
      </div>
    </div>
  );
}
