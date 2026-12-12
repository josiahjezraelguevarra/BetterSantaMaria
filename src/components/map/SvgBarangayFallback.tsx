'use client';

import { useMemo } from 'react';
import type {
  BarangayClassificationFilter,
  BarangayFeatureProperties,
  BarangayGeoJSON,
  MapMetricMode,
} from '@/types/map';

interface SvgBarangayFallbackProps {
  geojson: BarangayGeoJSON;
  metric: MapMetricMode;
  selectedSlug: string | null;
  filterClassification: BarangayClassificationFilter;
  onSelect: (props: BarangayFeatureProperties) => void;
  onRetry?: () => void;
  reason?: string;
}

const DISTRICT_COLORS: Record<string, string> = {
  Downtown: '#0032a0',
  North: '#0ea5e9',
  East: '#06a77d',
  West: '#f77f00',
  South: '#8b5cf6',
};

function getMetricColor(props: BarangayFeatureProperties, metric: MapMetricMode): string {
  if (metric === 'population') {
    const p = props.population2020;
    if (p >= 30000) return '#f77f00';
    if (p >= 20000) return '#0032a0';
    if (p >= 12000) return '#2563eb';
    if (p >= 6000) return '#60a5fa';
    return '#bfdbfe';
  }
  if (metric === 'density') {
    const d = props.densityPerKm2;
    if (d >= 7000) return '#e11d48';
    if (d >= 5000) return '#4f46e5';
    if (d >= 3500) return '#0ea5e9';
    if (d >= 2000) return '#34d399';
    return '#a7f3d0';
  }
  if (metric === 'district') {
    return DISTRICT_COLORS[props.district] || '#0032a0';
  }
  return props.classification === 'Urban' ? '#2563eb' : '#06a77d';
}

export default function SvgBarangayFallback({
  geojson,
  metric,
  selectedSlug,
  filterClassification,
  onSelect,
  onRetry,
  reason,
}: SvgBarangayFallbackProps) {
  const viewBox = { width: 800, height: 640, pad: 32 };

  const paths = useMemo(() => {
    const [minLng, minLat, maxLng, maxLat] = geojson.metadata.bbox;
    const spanLng = Math.max(maxLng - minLng, 0.001);
    const spanLat = Math.max(maxLat - minLat, 0.001);
    const drawW = viewBox.width - viewBox.pad * 2;
    const drawH = viewBox.height - viewBox.pad * 2;
    const scale = Math.min(drawW / spanLng, drawH / spanLat);
    const offsetX = viewBox.pad + (drawW - spanLng * scale) / 2;
    const offsetY = viewBox.pad + (drawH - spanLat * scale) / 2;

    const project = (lng: number, lat: number): [number, number] => [
      offsetX + (lng - minLng) * scale,
      offsetY + (maxLat - lat) * scale,
    ];

    const ringToD = (ring: number[][]) =>
      ring
        .map(([lng, lat], i) => {
          const [x, y] = project(lng, lat);
          return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ') + ' Z';

    return geojson.features.map((feat) => {
      let d = '';
      if (feat.geometry.type === 'Polygon') {
        const rings = feat.geometry.coordinates as number[][][];
        d = rings.map(ringToD).join(' ');
      } else {
        const polys = feat.geometry.coordinates as number[][][][];
        d = polys.map((poly) => poly.map(ringToD).join(' ')).join(' ');
      }
      const [cx, cy] = project(feat.properties.centroidLng, feat.properties.centroidLat);
      return { feature: feat, d, cx, cy };
    });
  }, [geojson, viewBox.height, viewBox.pad, viewBox.width]);

  return (
    <div className="relative w-full h-full bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100 flex flex-col items-center justify-center overflow-hidden">
      {reason && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur border border-amber-200 shadow-sm text-xs text-slate-700">
          <i className="bi bi-info-circle-fill text-amber-500" />
          <span>{reason}</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="ml-1 px-2 py-0.5 rounded-md bg-primary text-white font-semibold hover:bg-primary-dark transition-colors"
            >
              Retry 3D
            </button>
          )}
        </div>
      )}

      <svg
        viewBox={`0 0 ${viewBox.width} ${viewBox.height}`}
        className="w-full h-full max-h-full select-none p-4"
        role="img"
        aria-label="Interactive boundary map of Santa Maria, Bulacan and its 24 barangays"
      >
        {paths.map(({ feature, d, cx, cy }) => {
          const props = feature.properties;
          const isSelected = selectedSlug === props.slug;
          const matchesFilter =
            filterClassification === 'All' || props.classification === filterClassification;
          const fill = getMetricColor(props, metric);

          return (
            <g
              key={props.slug}
              className="cursor-pointer transition-opacity duration-200"
              style={{ opacity: matchesFilter ? 1 : 0.2 }}
              onClick={() => onSelect(props)}
              role="button"
              tabIndex={0}
              aria-label={`${props.name}, ${props.classification}, Population ${props.population2020.toLocaleString()}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(props);
                }
              }}
            >
              <path
                d={d}
                fill={fill}
                fillOpacity={isSelected ? 0.88 : 0.62}
                stroke={isSelected ? '#f77f00' : '#ffffff'}
                strokeWidth={isSelected ? 3 : 1.4}
              />
              <text
                x={cx}
                y={cy}
                textAnchor="middle"
                dominantBaseline="middle"
                className="pointer-events-none font-semibold"
                fill={isSelected ? '#0f172a' : '#1e293b'}
                fontSize={10.5}
                style={{ paintOrder: 'stroke', stroke: '#ffffff', strokeWidth: 3 }}
              >
                {props.name}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
