'use client';

import { useMemo, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import StyledDropdown from '@/components/ui/StyledDropdown';
import TurnstileWidget from '@/components/survey/TurnstileWidget';
import {
  SANTA_MARIA_BARANGAYS,
  SURVEY_EMOJIS,
  SURVEY_FREQUENCIES,
  SURVEY_FRUSTRATIONS,
  SURVEY_PRIORITIES,
  SURVEY_SECTORS,
  type SectorRatings,
  type SurveyFrequencyId,
  type SurveyFrustrationId,
  type SurveyPriorityId,
  type SurveyRatingValue,
  type SurveySectorId,
} from '@/types/survey';

interface SurveyFormProps {
  onSubmitted: () => void;
}

const API_BASE = process.env.NEXT_PUBLIC_SURVEY_API_BASE || '';

const INITIAL_SECTORS: Record<SurveySectorId, SurveyRatingValue | null> = {
  health: null,
  permits: null,
  infrastructure: null,
  sanitation: null,
  safety: null,
  transparency: null,
};

/** Bilingual 4-step anonymous citizen satisfaction and priority survey. */
export default function SurveyForm({ onSubmitted }: SurveyFormProps) {
  const { language } = useLanguage();
  const isFil = language === 'fil';

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [barangaySlug, setBarangaySlug] = useState<string>('');
  const [serviceFrequency, setServiceFrequency] = useState<SurveyFrequencyId | null>(null);
  const [overallRating, setOverallRating] = useState<SurveyRatingValue | null>(null);
  const [sectorRatings, setSectorRatings] =
    useState<Record<SurveySectorId, SurveyRatingValue | null>>(INITIAL_SECTORS);
  const [priorities, setPriorities] = useState<SurveyPriorityId[]>([]);
  const [topFrustration, setTopFrustration] = useState<SurveyFrustrationId | null>(null);
  const [comment, setComment] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [resetSignal, setResetSignal] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rateLimited, setRateLimited] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const barangayOptions = useMemo(
    () => [
      {
        value: '',
        label: isFil ? 'Huwag nang tukuyin (Opsyonal)' : 'Prefer not to say (Optional)',
      },
      ...SANTA_MARIA_BARANGAYS.map((b) => ({
        value: b.slug,
        label: `Brgy. ${b.name}`,
      })),
    ],
    [isFil]
  );

  const step2Complete =
    overallRating !== null && SURVEY_SECTORS.every((s) => sectorRatings[s.id] !== null);

  const handleTogglePriority = (id: SurveyPriorityId) => {
    setErrorMsg(null);
    setPriorities((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, id];
    });
  };

  const goNext = () => {
    setErrorMsg(null);
    if (step === 1) {
      if (!serviceFrequency) {
        setErrorMsg(
          isFil
            ? 'Pakipili kung gaano ka kadalas gumamit ng serbisyo ng munisipyo.'
            : 'Please choose how often you use or experience municipal services.'
        );
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!step2Complete) {
        setErrorMsg(
          isFil
            ? 'Pakirate ang pangkalahatang serbisyo at ang lahat ng 6 sektor.'
            : 'Please rate overall satisfaction and all 6 municipal service sectors.'
        );
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      if (priorities.length < 1) {
        setErrorMsg(
          isFil
            ? 'Pakipili ang kahit 1 hanggang 3 prayoridad na dapat unahin ng LGU.'
            : 'Please select 1 to 3 focus priorities for the municipal government.'
        );
        return;
      }
      setStep(4);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setRateLimited(false);

    if (!serviceFrequency || !overallRating || !step2Complete || priorities.length < 1 || !topFrustration) {
      setErrorMsg(
        isFil
          ? 'Pakikumpleto ang kinakailangang sagot bago magsumite.'
          : 'Please complete all required survey selections before submitting.'
      );
      return;
    }

    if (!turnstileToken) {
      setErrorMsg(
        isFil
          ? 'Pakikumpleto ang human verification check sa ibaba.'
          : 'Please complete the human verification check below.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/survey`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          barangaySlug: barangaySlug || null,
          serviceFrequency,
          overallRating,
          sectorRatings: sectorRatings as SectorRatings,
          priorities,
          topFrustration,
          comment: comment.trim(),
          language,
          turnstileToken,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        id?: string;
        code?: string;
        error?: string;
      };

      if (res.status === 429 || data.code === 'ALREADY_SUBMITTED_TODAY') {
        setRateLimited(true);
        setTurnstileToken('');
        setResetSignal((n) => n + 1);
        return;
      }

      if (!res.ok || !data.ok) {
        setErrorMsg(
          data.error ||
            (isFil
              ? 'Hindi naisumite ang iyong sagot. Pakisubukan muli.'
              : 'Could not submit your response. Please try again.')
        );
        setTurnstileToken('');
        setResetSignal((n) => n + 1);
        return;
      }

      setSubmittedId(data.id || 'submitted');
    } catch {
      setErrorMsg(
        isFil
          ? 'Hindi makakonekta sa survey server. Tiyaking may koneksyon o gumagana ang Workers API.'
          : 'Unable to reach the survey backend right now. Please check your connection or try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedId) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-10 border border-gray-200/80 dark:border-slate-700/80 shadow-sm text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center text-3xl">
          <i className="bi bi-check-circle-fill" />
        </div>
        <div className="space-y-2 max-w-lg mx-auto">
          <h2 className="text-2xl font-bold text-site-text">
            {isFil ? 'Maraming Salamat sa Iyong Boses!' : 'Thank You — Your Voice Has Been Recorded!'}
          </h2>
          <p className="text-sm text-site-text-muted leading-relaxed">
            {isFil
              ? 'Ang iyong anonymous na sagot ay naisama na sa live citizen satisfaction scorecard para sa Pamahalaang Bayan ng Santa Maria.'
              : 'Your anonymous ratings and priorities have been added to the live public scorecard for the Municipal Government of Santa Maria.'}
          </p>
          {comment.trim().length > 0 && (
            <p className="text-xs text-primary dark:text-blue-300 bg-primary/5 dark:bg-blue-500/10 border border-primary/15 dark:border-blue-400/20 rounded-xl px-3.5 py-2.5">
              {isFil
                ? 'Ang iyong isinulat na komento ay nakapila para sa pribadong review upang mapanatili ang iyong anonymity.'
                : 'Your optional written comment is stored securely for LGU/moderator review before appearing publicly.'}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onSubmitted}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary-dark text-white font-semibold text-sm transition-colors shadow-sm cursor-pointer"
          >
            <i className="bi bi-bar-chart-line-fill" />
            <span>{isFil ? 'Tingnan ang Live Results & Report' : 'View Live Results & LGU Report'}</span>
          </button>
        </div>
      </div>
    );
  }

  const stepsMeta = [
    { num: 1, title: isFil ? 'Dalas at Barangay' : 'Usage & Barangay' },
    { num: 2, title: isFil ? 'Emoji Rating' : 'Emoji Ratings' },
    { num: 3, title: isFil ? 'Top 3 Prayoridad' : 'Top 3 Priorities' },
    { num: 4, title: isFil ? 'Puna at Isumite' : 'Frustrations & Send' },
  ] as const;

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-8 border border-gray-200/80 dark:border-slate-700/80 shadow-sm space-y-6"
      noValidate
    >
      {/* 4-Step Progress Bar */}
      <div className="space-y-3 pb-4 border-b border-gray-100 dark:border-slate-800">
        <div className="grid grid-cols-4 gap-2">
          {stepsMeta.map((s) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  if (done) setStep(s.num);
                }}
                disabled={!done && !active}
                className={`text-left space-y-1.5 group ${done ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <div
                  className={`h-2 rounded-full transition-all ${
                    done
                      ? 'bg-emerald-500'
                      : active
                      ? 'bg-primary'
                      : 'bg-gray-200 dark:bg-slate-800'
                  }`}
                />
                <div
                  className={`text-[11px] font-semibold truncate ${
                    active
                      ? 'text-primary dark:text-blue-400'
                      : done
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-site-text-muted'
                  }`}
                >
                  {s.num}. {s.title}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 1: Frequency + Optional Barangay */}
      {step === 1 && (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-site-text mb-1">
              {isFil
                ? '1. Gaano ka kadalas gumamit ng serbisyo ng Pamahalaang Bayan?'
                : '1. How often do you use or interact with Santa Maria municipal services?'}
            </h2>
            <p className="text-xs sm:text-sm text-site-text-muted mb-4">
              {isFil
                ? 'Kasama rito ang palengke, RHU/ospital, business/civil permits, at araw-araw na imprastraktura.'
                : 'Includes clinics, civil registry, permits, public markets, or daily road/sanitation services.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Service usage frequency">
              {SURVEY_FREQUENCIES.map((freq) => {
                const selected = serviceFrequency === freq.id;
                return (
                  <button
                    key={freq.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setServiceFrequency(freq.id);
                      setErrorMsg(null);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-start justify-between gap-3 cursor-pointer ${
                      selected
                        ? 'border-primary bg-primary/5 dark:bg-blue-500/15 ring-2 ring-primary/20'
                        : 'border-gray-200 dark:border-slate-700 hover:border-primary/40 bg-slate-50/60 dark:bg-slate-800/50'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold text-site-text">
                        {isFil ? freq.label.fil : freq.label.en}
                      </div>
                      <div className="text-xs text-site-text-muted mt-0.5">
                        {isFil ? freq.hint.fil : freq.hint.en}
                      </div>
                    </div>
                    <i
                      className={`bi ${
                        selected
                          ? 'bi-check-circle-fill text-primary dark:text-blue-400'
                          : 'bi-circle text-gray-300 dark:text-slate-600'
                      } text-base shrink-0 mt-0.5`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200/80 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-site-text">
                {isFil ? 'Saang Barangay ka nakatira? (Opsyonal)' : 'Which Barangay are you in? (Optional)'}
              </div>
              <p className="text-xs text-site-text-muted mt-0.5">
                {isFil
                  ? 'Tumutulong ito upang makita ng LGU kung aling lugar ang nangangailangan ng atensyon.'
                  : 'Helps identify local neighborhood gaps. Barangays with <3 answers are grouped for privacy.'}
              </p>
            </div>
            <StyledDropdown
              value={barangaySlug}
              options={barangayOptions}
              onChange={setBarangaySlug}
              iconClass="bi-geo-alt"
              ariaLabel="Optional Barangay selection"
              align="right"
            />
          </div>
        </div>
      )}

      {/* Step 2: Overall & 6-Sector Emoji Satisfaction Ratings */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200/80 dark:border-slate-700/80 space-y-3">
            <div>
              <h2 className="text-lg font-bold text-site-text">
                {isFil
                  ? 'Pangkalahatang Kasiyahan sa Serbisyo ng Santa Maria'
                  : 'Overall Satisfaction with Santa Maria LGU Services'}
              </h2>
              <p className="text-xs text-site-text-muted">
                {isFil
                  ? 'Pumili ng emoji mula Napakapangit (1) hanggang Napakahusay (5).'
                  : 'Tap an emoji from Very Poor (1) to Excellent (5).'}
              </p>
            </div>
            <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Overall municipal satisfaction">
              {SURVEY_EMOJIS.map((em) => {
                const active = overallRating === em.value;
                return (
                  <button
                    key={em.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setOverallRating(em.value);
                      setErrorMsg(null);
                    }}
                    className={`py-2.5 px-1 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                      active
                        ? 'border-primary bg-primary/10 dark:bg-blue-500/20 ring-2 ring-primary/25 scale-[1.03]'
                        : 'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-primary/40'
                    }`}
                  >
                    <span className="text-2xl sm:text-3xl leading-none">{em.emoji}</span>
                    <span className="text-[10px] sm:text-xs font-semibold text-site-text text-center leading-tight">
                      {isFil ? em.label.fil : em.label.en}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-base font-bold text-site-text">
              {isFil
                ? 'I-rate ang bawat pangunahing sektor (6 Sektor):'
                : 'Rate each core municipal sector (6 Sectors):'}
            </h3>
            <div className="space-y-3">
              {SURVEY_SECTORS.map((sector) => {
                const currentVal = sectorRatings[sector.id];
                return (
                  <div
                    key={sector.id}
                    className="p-3.5 sm:p-4 rounded-xl border border-gray-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900/80 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 dark:bg-blue-500/15 text-primary dark:text-blue-400 flex items-center justify-center text-base shrink-0 mt-0.5">
                        <i className={`bi ${sector.icon}`} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-site-text">
                          {isFil ? sector.label.fil : sector.label.en}
                        </div>
                        <div className="text-xs text-site-text-muted">
                          {isFil ? sector.description.fil : sector.description.en}
                        </div>
                      </div>
                    </div>

                    <div
                      className="grid grid-cols-5 gap-1.5 shrink-0"
                      role="radiogroup"
                      aria-label={isFil ? sector.label.fil : sector.label.en}
                    >
                      {SURVEY_EMOJIS.map((em) => {
                        const isSelected = currentVal === em.value;
                        return (
                          <button
                            key={em.value}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            aria-label={`${sector.label.en}: ${em.label.en}`}
                            title={isFil ? em.label.fil : em.label.en}
                            onClick={() => {
                              setSectorRatings((prev) => ({ ...prev, [sector.id]: em.value }));
                              setErrorMsg(null);
                            }}
                            className={`w-10 h-10 rounded-xl border flex items-center justify-center text-xl transition-all cursor-pointer ${
                              isSelected
                                ? 'border-primary bg-primary/15 dark:bg-blue-500/25 ring-2 ring-primary/30 scale-105'
                                : 'border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-primary/40 opacity-85 hover:opacity-100'
                            }`}
                          >
                            {em.emoji}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Top 3 Priorities */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-site-text">
                {isFil
                  ? '3. Saan dapat unang magpokus at magbigay ng solusyon ang Pamahalaang Bayan?'
                  : '3. Which areas should the municipal government prioritize for action?'}
              </h2>
              <p className="text-xs sm:text-sm text-site-text-muted mt-0.5">
                {isFil
                  ? 'Pumili ng hanggang tatlong (3) pinakamahalagang solusyon para sa Santa Maria.'
                  : 'Select 1 to 3 top priorities where the LGU should focus budget and immediate action.'}
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border ${
                priorities.length === 3
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700'
                  : 'bg-primary/10 dark:bg-blue-500/15 text-primary dark:text-blue-300 border-primary/20 dark:border-blue-500/30'
              }`}
            >
              {priorities.length} / 3 {isFil ? 'Napili' : 'Selected'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SURVEY_PRIORITIES.map((item) => {
              const selected = priorities.includes(item.id);
              const disabled = !selected && priorities.length >= 3;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTogglePriority(item.id)}
                  disabled={disabled}
                  aria-pressed={selected}
                  className={`p-3.5 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                    selected
                      ? 'border-primary bg-primary/5 dark:bg-blue-500/15 ring-2 ring-primary/20 cursor-pointer'
                      : disabled
                      ? 'border-gray-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 opacity-50 cursor-not-allowed'
                      : 'border-gray-200 dark:border-slate-700 hover:border-primary/40 bg-slate-50/60 dark:bg-slate-800/50 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-lg flex items-center justify-center text-base shrink-0 ${
                        selected
                          ? 'bg-primary text-white'
                          : 'bg-white dark:bg-slate-900 text-primary dark:text-blue-400 border border-gray-200 dark:border-slate-700'
                      }`}
                    >
                      <i className={`bi ${item.icon}`} />
                    </span>
                    <span className="text-sm font-semibold text-site-text leading-snug">
                      {isFil ? item.label.fil : item.label.en}
                    </span>
                  </div>
                  <i
                    className={`bi ${
                      selected
                        ? 'bi-check-square-fill text-primary dark:text-blue-400'
                        : 'bi-square text-gray-300 dark:text-slate-600'
                    } text-base shrink-0`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 4: Main Frustration + Optional Anonymous Comment + Turnstile */}
      {step === 4 && (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-site-text mb-1">
              {isFil
                ? '4. Ano ang pinakamalaking problema o pagkadismaya mo sa kasalukuyan?'
                : '4. What is your biggest frustration with current municipal services or city conditions?'}
            </h2>
            <p className="text-xs sm:text-sm text-site-text-muted mb-3">
              {isFil
                ? 'Piliin ang isyung pinaka-nakakaapekto sa iyo o sa iyong pamilya.'
                : 'Choose the issue that affects your household most right now.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup" aria-label="Main frustration">
              {SURVEY_FRUSTRATIONS.map((fr) => {
                const selected = topFrustration === fr.id;
                return (
                  <button
                    key={fr.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setTopFrustration(fr.id);
                      setErrorMsg(null);
                    }}
                    className={`p-3 rounded-xl border text-left text-xs sm:text-sm font-medium transition-all flex items-center justify-between gap-2.5 cursor-pointer ${
                      selected
                        ? 'border-primary bg-primary/5 dark:bg-blue-500/15 text-site-text ring-2 ring-primary/20 font-semibold'
                        : 'border-gray-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 text-site-text hover:border-primary/40'
                    }`}
                  >
                    <span>{isFil ? fr.label.fil : fr.label.en}</span>
                    <i
                      className={`bi ${
                        selected
                          ? 'bi-check-circle-fill text-primary dark:text-blue-400'
                          : 'bi-circle text-gray-300 dark:text-slate-600'
                      } shrink-0`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="survey-comment" className="text-sm font-bold text-site-text">
                {isFil ? 'Maikling Komento o Suhestiyon (Opsyonal)' : 'Short Comment or Specific Suggestion (Optional)'}
              </label>
              <span className="text-xs font-mono text-site-text-muted">{comment.length} / 500</span>
            </div>
            <textarea
              id="survey-comment"
              rows={3}
              maxLength={500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={
                isFil
                  ? 'Halimbawa: Sana mapalitan ang mga sirang ilaw sa kalsada ng Caypombo o mapabilis ang business renewal...'
                  : 'Example: Please fix broken streetlights near the public market or speed up health clearance queues...'
              }
              className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-site-text placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <p className="text-[11px] text-site-text-muted flex items-center gap-1.5">
              <i className="bi bi-incognito text-primary dark:text-blue-400" />
              <span>
                {isFil
                  ? 'Huwag ilagay ang iyong pangalan, numero, o email upang manatiling 100% anonymous.'
                  : 'Please do not include your name, phone number, or email to stay 100% anonymous.'}
              </span>
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200/80 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-primary dark:text-blue-400 flex items-center gap-1.5">
                <i className="bi bi-shield-lock-fill" />
                <span>{isFil ? 'Proteksyon Kontra Spam' : 'Anonymous Anti-Spam Check'}</span>
              </div>
              <p className="text-xs text-site-text-muted max-w-sm">
                {isFil
                  ? 'Pinipigilan ng Cloudflare Turnstile ang bots nang hindi kumukuha ng personal na impormasyon.'
                  : 'Cloudflare Turnstile prevents automated spam without collecting personal data or tracking cookies.'}
              </p>
            </div>
            <TurnstileWidget
              onToken={(t) => {
                setTurnstileToken(t);
                setErrorMsg(null);
              }}
              onExpire={() => setTurnstileToken('')}
              resetSignal={resetSignal}
              language={language}
            />
          </div>
        </div>
      )}

      {/* Rate-Limited (429) Banner */}
      {rateLimited && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-200 text-xs sm:text-sm flex items-start gap-3"
        >
          <i className="bi bi-clock-history text-lg shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">
              {isFil ? 'Nakapagsumite na mula sa network na ito ngayon' : 'Already submitted today from this network'}
            </div>
            <p className="opacity-90">
              {isFil
                ? 'Upang manatiling patas ang resulta, isang anonymous na sagot lamang bawat 24 oras ang pinapayagan. Maaari mo pa ring tingnan ang Live Results!'
                : 'To keep results fair and prevent ballot-stuffing, only 1 anonymous response per 24 hours is accepted. You can still view the Live Results!'}
            </p>
          </div>
        </div>
      )}

      {/* Validation / Submission Error Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-300 text-xs sm:text-sm flex items-center gap-2.5"
        >
          <i className="bi bi-exclamation-circle-fill shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Step Navigation Buttons */}
      <div className="flex items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setStep((prev) => (prev - 1) as 1 | 2 | 3 | 4);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-site-text hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold transition-colors cursor-pointer"
          >
            <i className="bi bi-arrow-left" />
            <span>{isFil ? 'Bumalik' : 'Back'}</span>
          </button>
        ) : (
          <div className="text-xs text-site-text-muted flex items-center gap-1.5">
            <i className="bi bi-lock-fill text-emerald-600 dark:text-emerald-400" />
            <span>{isFil ? 'Walang login o email kailangan' : 'No login or email required'}</span>
          </div>
        )}

        {step < 4 ? (
          <button
            type="button"
            onClick={goNext}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-dark text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer ml-auto"
          >
            <span>{isFil ? 'Susunod' : 'Continue'}</span>
            <i className="bi bi-arrow-right" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-dark disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer ml-auto"
          >
            {submitting ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                <span>{isFil ? 'Isinusumite...' : 'Submitting...'}</span>
              </>
            ) : (
              <>
                <i className="bi bi-send-fill" />
                <span>{isFil ? 'Isumite ang Anonymous na Sagot' : 'Submit Anonymous Response'}</span>
              </>
            )}
          </button>
        )}
      </div>
    </form>
  );
}
