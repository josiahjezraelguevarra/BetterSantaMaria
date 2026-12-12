'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';
import SantaMariaMapLoader from '@/components/map/SantaMariaMapLoader';
import StyledDropdown from '@/components/ui/StyledDropdown';
import type {
  BarangayClassificationFilter,
  BarangayDistrictFilter,
  BarangayFeatureProperties,
} from '@/types/map';
import demographicsData from '../../../public/data/demographics.json';

type SortKey = 'name' | 'population' | 'density' | 'area';

function BarangayQuerySync({
  onSelectFromUrl,
}: {
  onSelectFromUrl: (slug: string) => void;
}) {
  const searchParams = useSearchParams();
  const slug = searchParams.get('barangay');

  useEffect(() => {
    if (slug) {
      onSelectFromUrl(slug);
    }
  }, [slug, onSelectFromUrl]);

  return null;
}

export default function StatisticsPage() {
  const { t } = useLanguage();
  const mapSectionRef = useRef<HTMLElement>(null);

  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [classificationFilter, setClassificationFilter] =
    useState<BarangayClassificationFilter>('All');
  const [districtFilter, setDistrictFilter] =
    useState<BarangayDistrictFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('population');

  const barangays = demographicsData.barangays;
  const totalPopulation = demographicsData.population.total;

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return barangays
      .filter((b) => {
        if (classificationFilter !== 'All' && b.classification !== classificationFilter) {
          return false;
        }
        if (districtFilter !== 'All' && b.district !== districtFilter) {
          return false;
        }
        if (!q) return true;
        return (
          b.name.toLowerCase().includes(q) ||
          b.district.toLowerCase().includes(q) ||
          b.classification.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'population') return b.population_2020 - a.population_2020;
        if (sortBy === 'density') return b.density_per_km2 - a.density_per_km2;
        if (sortBy === 'area') return b.area_km2 - a.area_km2;
        return a.name.localeCompare(b.name);
      });
  }, [barangays, classificationFilter, districtFilter, searchQuery, sortBy]);

  const activeStats = useMemo(() => {
    const scope = barangays.filter((b) => {
      if (classificationFilter !== 'All' && b.classification !== classificationFilter) {
        return false;
      }
      if (districtFilter !== 'All' && b.district !== districtFilter) {
        return false;
      }
      return true;
    });
    const pop = scope.reduce((sum, b) => sum + b.population_2020, 0);
    const area = scope.reduce((sum, b) => sum + b.area_km2, 0);
    return {
      count: scope.length,
      population: pop,
      area: Number(area.toFixed(2)),
    };
  }, [barangays, classificationFilter, districtFilter]);

  const handleSelectFromMap = useCallback((b: BarangayFeatureProperties | null) => {
    setSelectedSlug(b ? b.slug : null);
  }, []);

  const handleFocusRowOnMap = (slug: string) => {
    setSelectedSlug(slug);
    mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <Suspense fallback={null}>
        <BarangayQuerySync onSelectFromUrl={setSelectedSlug} />
      </Suspense>

      <div className="container-site">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">{t('nav-home')}</Link>
          <span>/</span>
          <span aria-current="page">{t('nav-statistics')}</span>
        </nav>
      </div>

      <section className="page-header">
        <div className="container-site">
          <div className="page-header-content">
            <span className="page-header-badge">
              <i className="bi bi-bar-chart-fill"></i>
              <span>PSA Census &amp; Municipal Planning</span>
            </span>
            <h1>{t('nav-statistics')}</h1>
            <p className="page-header-desc">
              Official demographics, spatial distribution, and barangay profiles of the Municipality of Santa Maria, Bulacan.
            </p>
          </div>
        </div>
      </section>

      {/* Key Metric Highlights */}
      <section className="py-6 sm:py-8 bg-bg-alt border-b border-gray-200/60">
        <div className="container-site">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white border border-gray-200/80 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-primary flex items-center justify-center text-lg mb-3">
                <i className="bi bi-people-fill"></i>
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-site-text tracking-tight tabular-nums">
                {activeStats.population.toLocaleString()}
              </div>
              <div className="text-xs sm:text-sm font-medium text-site-text-muted mt-1">
                {classificationFilter === 'All'
                  ? `Total Population (${demographicsData.population.source} ${demographicsData.population.year})`
                  : `${classificationFilter} Barangay Population`}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-gray-200/80 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-lg mb-3">
                <i className="bi bi-geo-alt-fill"></i>
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-site-text tracking-tight tabular-nums">
                {classificationFilter === 'All' ? demographicsData.land_area_km2 : activeStats.area} km²
              </div>
              <div className="text-xs sm:text-sm font-medium text-site-text-muted mt-1">
                {classificationFilter === 'All' ? 'Total Land Area' : `${classificationFilter} Land Area`}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-gray-200/80 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-lg mb-3">
                <i className="bi bi-grid-3x3-gap-fill"></i>
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-site-text tracking-tight tabular-nums">
                {activeStats.count}
              </div>
              <div className="text-xs sm:text-sm font-medium text-site-text-muted mt-1">
                {classificationFilter === 'All'
                  ? 'Official Barangays'
                  : `${classificationFilter} Barangays`}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-gray-200/80 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-lg mb-3">
                <i className="bi bi-award-fill"></i>
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-site-text tracking-tight">
                {demographicsData.income_class}
              </div>
              <div className="text-xs sm:text-sm font-medium text-site-text-muted mt-1">
                LGU Income Classification
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Map #2: Interactive 3D Demographic Data Map */}
      <section
        id="interactive-map"
        ref={mapSectionRef}
        className="py-8 sm:py-10 bg-white border-b border-gray-200/60"
        aria-labelledby="stats-map-heading"
      >
        <div className="container-site">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-primary uppercase mb-1">
                <i className="bi bi-globe-asia-australia"></i> Spatial Demographics
              </span>
              <h2 id="stats-map-heading" className="text-2xl sm:text-3xl font-bold text-site-text">
                {t('map-stats-title')}
              </h2>
              <p className="text-sm text-site-text-muted mt-1 max-w-2xl">
                {t('map-stats-subtitle')} Click any extruded barangay or choose a row in the table below to inspect live census metrics.
              </p>
            </div>
            {selectedSlug && (
              <button
                type="button"
                onClick={() => setSelectedSlug(null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-site-text transition-colors self-start md:self-auto"
              >
                <i className="bi bi-x-circle"></i>
                <span>Clear Selection</span>
              </button>
            )}
          </div>

          <div className="rounded-2xl border border-gray-200/80 bg-slate-50/50 p-2 sm:p-3 shadow-sm">
            <SantaMariaMapLoader
              variant="statistics"
              initialMetric="population"
              heightClass="h-[520px] sm:h-[580px] lg:h-[620px]"
              selectedSlug={selectedSlug}
              filterClassification={classificationFilter}
              filterDistrict={districtFilter}
              onSelectBarangay={handleSelectFromMap}
              onFilterChange={setClassificationFilter}
              onDistrictFilterChange={setDistrictFilter}
            />
          </div>
        </div>
      </section>

      {/* 24 Barangays Synchronized Data Table */}
      <section className="py-8 sm:py-10 bg-bg-alt" aria-labelledby="barangays-table-heading">
        <div className="container-site">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
            <div>
              <h2 id="barangays-table-heading" className="text-2xl font-bold text-primary flex items-center gap-2">
                <i className="bi bi-houses"></i>
                <span>Barangays of Santa Maria, Bulacan</span>
              </h2>
              <p className="text-sm text-site-text-muted mt-1">
                Complete roster of all 24 barangays synchronized with the 3D demographic map above.
              </p>
            </div>

            {/* Table Controls: Search, Filter & Sort */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <i className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400"></i>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter table..."
                  aria-label="Filter barangays table"
                  className="pl-8 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-white text-site-text focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="inline-flex items-center p-1 rounded-xl bg-white border border-gray-200 text-xs font-semibold">
                {(['All', 'Urban', 'Rural'] as const).map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setClassificationFilter(cls)}
                    className={`px-3 py-1.5 rounded-lg transition-colors ${
                      classificationFilter === cls
                        ? 'bg-primary text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {cls === 'All' ? 'All (24)' : `${cls} (12)`}
                  </button>
                ))}
              </div>

              <StyledDropdown
                value={districtFilter}
                onChange={setDistrictFilter}
                prefix="District:"
                iconClass="bi-geo-alt"
                ariaLabel="Filter by district"
                options={[
                  { value: 'All', label: 'All' },
                  { value: 'Downtown', label: 'Downtown' },
                  { value: 'North', label: 'North' },
                  { value: 'East', label: 'East' },
                  { value: 'West', label: 'West' },
                  { value: 'South', label: 'South' },
                ]}
              />

              <StyledDropdown
                value={sortBy}
                onChange={setSortBy}
                prefix="Sort:"
                iconClass="bi-sort-down"
                ariaLabel="Sort barangays by"
                align="right"
                options={[
                  { value: 'population', label: 'Highest Population' },
                  { value: 'density', label: 'Highest Density' },
                  { value: 'area', label: 'Largest Area' },
                  { value: 'name', label: 'Name (A–Z)' },
                ]}
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[740px]">
                <thead>
                  <tr className="bg-primary/5 border-b border-primary/15 text-xs uppercase tracking-wider text-site-text">
                    <th className="py-3.5 px-4 w-14">#</th>
                    <th className="py-3.5 px-4">Barangay</th>
                    <th className="py-3.5 px-4">District</th>
                    <th className="py-3.5 px-4">Classification</th>
                    <th className="py-3.5 px-4">2020 Population</th>
                    <th className="py-3.5 px-4 text-right">Area (km²)</th>
                    <th className="py-3.5 px-4 text-right">Density (/km²)</th>
                    <th className="py-3.5 px-4 text-right">3D Map</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filteredRows.length > 0 ? (
                    filteredRows.map((b, idx) => {
                      const isSelected = selectedSlug === b.slug;
                      const share = ((b.population_2020 / totalPopulation) * 100).toFixed(1);
                      return (
                        <tr
                          key={b.slug}
                          onClick={() => handleFocusRowOnMap(b.slug)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-primary/8 ring-1 ring-inset ring-primary/30'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-3 px-4 text-xs text-site-text-muted tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-4 font-semibold text-site-text">
                            {b.name}
                          </td>
                          <td className="py-3 px-4 text-xs text-site-text-muted">
                            {b.district}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                b.classification === 'Urban'
                                  ? 'bg-primary/10 text-primary'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {b.classification}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <span className="font-bold tabular-nums w-16">
                                {b.population_2020.toLocaleString()}
                              </span>
                              <div className="hidden sm:block w-24 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-primary"
                                  style={{
                                    width: `${Math.min(100, (b.population_2020 / 42000) * 100)}%`,
                                  }}
                                />
                              </div>
                              <span className="text-xs text-site-text-muted tabular-nums">
                                {share}%
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-site-text-muted">
                            {b.area_km2.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-medium">
                            {b.density_per_km2.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleFocusRowOnMap(b.slug);
                              }}
                              aria-label={`Focus ${b.name} on 3D map`}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                isSelected
                                  ? 'bg-primary text-white'
                                  : 'bg-primary/10 text-primary hover:bg-primary hover:text-white'
                              }`}
                            >
                              <i className="bi bi-crosshair"></i>
                              <span>Focus 3D</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-10 px-4 text-center text-sm text-site-text-muted">
                        No barangays match &ldquo;{searchQuery}&rdquo;.{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            setClassificationFilter('All');
                            setDistrictFilter('All');
                          }}
                          className="text-primary font-semibold hover:underline ml-1"
                        >
                          Reset filters
                        </button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
