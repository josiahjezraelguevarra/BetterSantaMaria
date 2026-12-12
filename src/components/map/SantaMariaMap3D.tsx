'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type {
  BarangayClassificationFilter,
  BarangayDistrictFilter,
  BarangayFeatureProperties,
  BarangayGeoJSON,
  CivicLandmark,
  LandmarkCategory,
  LandmarkCategoryFilter,
  MapMetricMode,
  MapStyleId,
  SantaMariaMapProps,
} from '@/types/map';
import SvgBarangayFallback from './SvgBarangayFallback';
import { useTheme } from '@/contexts/ThemeContext';

const SOURCE_MASK = 'santa-maria-mask';
const SOURCE_BARANGAYS = 'santa-maria-barangays';
const SOURCE_CENTROIDS = 'santa-maria-centroids';
const SOURCE_POIS = 'santa-maria-pois';

const LAYER_OUTSIDE_MASK = 'santa-maria-outside-mask';
const LAYER_EXTRUSION = 'barangay-extrusion';
const LAYER_FILL = 'barangay-fill';
const LAYER_BORDER = 'barangay-border';
const LAYER_HALO = 'barangay-selected-outline';
const LAYER_LABELS = 'barangay-labels';
const LAYER_POI_POINTS = 'poi-points';

const MAP_STYLES: Record<MapStyleId, { label: string; url: string; dark: boolean }> = {
  liberty: {
    label: 'Civic 3D',
    url: 'https://tiles.openfreemap.org/styles/liberty',
    dark: false,
  },
  positron: {
    label: 'Minimal',
    url: 'https://tiles.openfreemap.org/styles/positron',
    dark: false,
  },
  dark: {
    label: 'Dark',
    url: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
    dark: true,
  },
};

const LOCAL_3D_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {},
  layers: [
    {
      id: 'local-civic-bg',
      type: 'background',
      paint: {
        'background-color': '#eef2f7',
      },
    },
  ],
};

const LANDMARK_STYLE: Record<
  LandmarkCategory,
  { icon: string; bg: string; label: string; short: string; priority: number }
> = {
  government: { icon: 'bi-bank2', bg: '#0032a0', label: 'Gov & Safety', short: 'Gov', priority: 1 },
  health: { icon: 'bi-hospital-fill', bg: '#dc2626', label: 'Hospital / Health', short: 'Health', priority: 2 },
  'barangay-hall': { icon: 'bi-building-fill', bg: '#0f766e', label: 'Barangay Hall', short: 'Brgy Halls', priority: 3 },
  establishment: { icon: 'bi-shop', bg: '#d97706', label: 'Establishment', short: 'Places', priority: 4 },
  education: { icon: 'bi-mortarboard-fill', bg: '#7c3aed', label: 'School / College', short: 'Schools', priority: 5 },
};

function createTeardropPinImage(
  category: LandmarkCategory
): { width: number; height: number; data: Uint8ClampedArray } | null {
  if (typeof document === 'undefined') return null;
  const w = 56;
  const h = 68;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const color = LANDMARK_STYLE[category].bg;
  const cx = 28;
  const cy = 24;
  const r = 18.5;
  const tipY = 60;

  // Ground shadow at pin tip
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, tipY + 2, 9, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Classic teardrop path
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, tipY);
  ctx.bezierCurveTo(cx - 5, 49, cx - r, 37, cx - r, cy);
  ctx.arc(cx, cy, r, Math.PI, 0, false);
  ctx.bezierCurveTo(cx + r, 37, cx + 5, 49, cx, tipY);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();

  // Crisp white centered vector icon
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (category === 'health') {
    // Medical cross
    ctx.fillRect(cx - 2.6, cy - 8.5, 5.2, 17);
    ctx.fillRect(cx - 8.5, cy - 2.6, 17, 5.2);
  } else if (category === 'education') {
    // Graduation cap
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8.5);
    ctx.lineTo(cx + 11, cy - 2.5);
    ctx.lineTo(cx, cy + 3.5);
    ctx.lineTo(cx - 11, cy - 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 6.5, cy + 1);
    ctx.lineTo(cx - 6.5, cy + 6.5);
    ctx.quadraticCurveTo(cx, cy + 10, cx + 6.5, cy + 6.5);
    ctx.lineTo(cx + 6.5, cy + 1);
    ctx.lineWidth = 2.2;
    ctx.stroke();
  } else if (category === 'barangay-hall') {
    // Civic hall house
    ctx.beginPath();
    ctx.moveTo(cx, cy - 9);
    ctx.lineTo(cx + 9.5, cy - 1);
    ctx.lineTo(cx + 7, cy - 1);
    ctx.lineTo(cx + 7, cy + 7.5);
    ctx.lineTo(cx + 2, cy + 7.5);
    ctx.lineTo(cx + 2, cy + 2);
    ctx.lineTo(cx - 2, cy + 2);
    ctx.lineTo(cx - 2, cy + 7.5);
    ctx.lineTo(cx - 7, cy + 7.5);
    ctx.lineTo(cx - 7, cy - 1);
    ctx.lineTo(cx - 9.5, cy - 1);
    ctx.closePath();
    ctx.fill();
  } else if (category === 'government') {
    // Classical portico
    ctx.beginPath();
    ctx.moveTo(cx, cy - 9.5);
    ctx.lineTo(cx + 9.5, cy - 3.5);
    ctx.lineTo(cx - 9.5, cy - 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - 7.5, cy - 2, 2.5, 8);
    ctx.fillRect(cx - 1.25, cy - 2, 2.5, 8);
    ctx.fillRect(cx + 5, cy - 2, 2.5, 8);
    ctx.fillRect(cx - 9.5, cy + 6.5, 19, 2.5);
  } else {
    // Storefront / star marker
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI / 5) * i - Math.PI / 2;
      const rad = i % 2 === 0 ? 9 : 4.2;
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  return { width: w, height: h, data: ctx.getImageData(0, 0, w, h).data };
}

function buildPoisGeoJson(
  items: CivicLandmark[]
): GeoJSON.FeatureCollection<
  GeoJSON.Point,
  {
    id: string;
    name: string;
    category: LandmarkCategory;
    iconId: string;
    priority: number;
    kind: string;
    barangayName: string;
  }
> {
  return {
    type: 'FeatureCollection',
    features: items
      .filter((lm) => lm.id !== 'municipal-hall')
      .map((lm) => ({
        type: 'Feature',
        properties: {
          id: lm.id,
          name: lm.name,
          category: lm.category,
          iconId: `pin-${lm.category}`,
          priority: LANDMARK_STYLE[lm.category].priority,
          kind: lm.kind || LANDMARK_STYLE[lm.category].label,
          barangayName: lm.barangayName,
        },
        geometry: {
          type: 'Point',
          coordinates: lm.coordinates,
        },
      })),
  };
}

const MUNICIPAL_AVG_POP = 12076;
const MUNICIPAL_AVG_DENSITY = 3188;

function hasWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function buildBaseColorExpression(metric: MapMetricMode): maplibregl.ExpressionSpecification {
  if (metric === 'population') {
    return [
      'interpolate',
      ['linear'],
      ['get', 'population2020'],
      2000,
      '#bfdbfe',
      8000,
      '#60a5fa',
      15000,
      '#2563eb',
      25000,
      '#0032a0',
      42000,
      '#f77f00',
    ];
  }
  if (metric === 'density') {
    return [
      'interpolate',
      ['linear'],
      ['get', 'densityPerKm2'],
      1000,
      '#a7f3d0',
      2500,
      '#34d399',
      4500,
      '#0ea5e9',
      6500,
      '#4f46e5',
      9200,
      '#e11d48',
    ];
  }
  if (metric === 'district') {
    return [
      'match',
      ['get', 'district'],
      'Downtown',
      '#0032a0',
      'North',
      '#0ea5e9',
      'East',
      '#06a77d',
      'West',
      '#f77f00',
      'South',
      '#8b5cf6',
      '#64748b',
    ];
  }
  return [
    'match',
    ['get', 'classification'],
    'Urban',
    '#2563eb',
    'Rural',
    '#06a77d',
    '#64748b',
  ];
}

const DISTRICT_OPTIONS: BarangayDistrictFilter[] = [
  'All',
  'Downtown',
  'North',
  'East',
  'West',
  'South',
];

function buildFilterCondition(
  classification: BarangayClassificationFilter,
  district: BarangayDistrictFilter
): maplibregl.ExpressionSpecification | null {
  if (classification === 'All' && district === 'All') return null;
  if (classification !== 'All' && district === 'All') {
    return ['==', ['get', 'classification'], classification];
  }
  if (classification === 'All' && district !== 'All') {
    return ['==', ['get', 'district'], district];
  }
  return [
    'all',
    ['==', ['get', 'classification'], classification],
    ['==', ['get', 'district'], district],
  ];
}

function buildColorExpression(
  metric: MapMetricMode,
  classification: BarangayClassificationFilter,
  district: BarangayDistrictFilter,
  isDark: boolean
): maplibregl.ExpressionSpecification {
  const baseColor = buildBaseColorExpression(metric);
  const mutedColor = isDark ? '#334155' : '#cbd5e1';

  const highlightedColor: maplibregl.ExpressionSpecification = [
    'case',
    ['boolean', ['feature-state', 'selected'], false],
    '#f77f00',
    baseColor,
  ];

  const cond = buildFilterCondition(classification, district);
  if (!cond) return highlightedColor;

  return ['case', cond, highlightedColor, mutedColor];
}

function buildExtrusionHeightExpression(
  metric: MapMetricMode,
  classification: BarangayClassificationFilter,
  district: BarangayDistrictFilter
): maplibregl.ExpressionSpecification {
  let activeHeight: maplibregl.ExpressionSpecification;

  if (metric === 'population') {
    activeHeight = [
      '+',
      [
        'interpolate',
        ['linear'],
        ['get', 'population2020'],
        2000,
        90,
        42000,
        1350,
      ],
      [
        'case',
        ['boolean', ['feature-state', 'selected'], false],
        220,
        ['boolean', ['feature-state', 'hover'], false],
        110,
        0,
      ],
    ];
  } else if (metric === 'density') {
    activeHeight = [
      '+',
      [
        'interpolate',
        ['linear'],
        ['get', 'densityPerKm2'],
        1000,
        90,
        9200,
        1350,
      ],
      [
        'case',
        ['boolean', ['feature-state', 'selected'], false],
        220,
        ['boolean', ['feature-state', 'hover'], false],
        110,
        0,
      ],
    ];
  } else {
    activeHeight = [
      'case',
      ['boolean', ['feature-state', 'selected'], false],
      420,
      ['boolean', ['feature-state', 'hover'], false],
      240,
      75,
    ];
  }

  const cond = buildFilterCondition(classification, district);
  if (!cond) return activeHeight;

  return ['case', cond, activeHeight, 15];
}

function buildFillOpacityExpression(
  classification: BarangayClassificationFilter,
  district: BarangayDistrictFilter
): maplibregl.ExpressionSpecification {
  const activeExpr: maplibregl.ExpressionSpecification = [
    'case',
    ['boolean', ['feature-state', 'selected'], false],
    0.82,
    ['boolean', ['feature-state', 'hover'], false],
    0.68,
    0.48,
  ];

  const cond = buildFilterCondition(classification, district);
  if (!cond) return activeExpr;

  return ['case', cond, activeExpr, 0.12];
}

export default function SantaMariaMap3D({
  variant,
  heightClass = 'h-[520px] sm:h-[580px]',
  initialMetric,
  selectedSlug: controlledSlug,
  filterClassification: controlledFilter,
  filterDistrict: controlledDistrict,
  onSelectBarangay,
  onFilterChange,
  onDistrictFilterChange,
  onDataLoaded,
}: SantaMariaMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const filterMenuRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const hoveredIdRef = useRef<number | null>(null);
  const selectedIdRef = useRef<number | null>(null);
  const mapReadyRef = useRef(false);
  const offlineTilesRef = useRef(false);

  const [geojson, setGeojson] = useState<BarangayGeoJSON | null>(null);
  const [maskGeojson, setMaskGeojson] = useState<GeoJSON.FeatureCollection | null>(null);
  const [landmarks, setLandmarks] = useState<CivicLandmark[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);
  const [offlineTiles, setOfflineTiles] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  const hasSidebar = variant === 'civic';
  const { theme } = useTheme();

  const [metric, setMetric] = useState<MapMetricMode>(
    initialMetric ?? (variant === 'statistics' ? 'population' : 'boundaries')
  );
  const [styleId, setStyleId] = useState<MapStyleId>(() =>
    theme === 'dark' ? 'dark' : 'positron'
  );
  const prevThemeRef = useRef(theme);
  const [is3D, setIs3D] = useState<boolean>(() => !prefersReducedMotion());
  const [showLandmarks, setShowLandmarks] = useState<boolean>(variant === 'civic');
  const [landmarkFilter, setLandmarkFilter] = useState<LandmarkCategoryFilter>('all');
  const [filterOpen, setFilterOpen] = useState(false);

  const [internalSlug, setInternalSlug] = useState<string | null>(null);
  const activeSlug = controlledSlug !== undefined ? controlledSlug : internalSlug;

  const [internalFilter, setInternalFilter] = useState<BarangayClassificationFilter>('All');
  const activeFilter =
    controlledFilter !== undefined ? controlledFilter : internalFilter;

  const [internalDistrict, setInternalDistrict] = useState<BarangayDistrictFilter>('All');
  const activeDistrict =
    controlledDistrict !== undefined ? controlledDistrict : internalDistrict;

  const [hoveredBarangay, setHoveredBarangay] =
    useState<BarangayFeatureProperties | null>(null);
  const [selectedLandmark, setSelectedLandmark] = useState<CivicLandmark | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarTab, setSidebarTab] = useState<'barangays' | 'landmarks'>('barangays');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  // Open sidebar by default on wide screens only when sidebar is enabled
  useEffect(() => {
    if (hasSidebar && typeof window !== 'undefined' && window.innerWidth >= 1024) {
      setSidebarOpen(true);
    }
  }, [hasSidebar]);

  // Refs for latest values inside MapLibre callbacks (prevents map teardown on prop/state changes)
  const latestRef = useRef({
    metric,
    is3D,
    activeFilter,
    activeDistrict,
    activeSlug,
    styleId,
    geojson,
    maskGeojson,
    landmarks,
    landmarkFilter,
    showLandmarks,
    variant,
    hasSidebar,
    sidebarOpen,
  });
  latestRef.current = {
    metric,
    is3D,
    activeFilter,
    activeDistrict,
    activeSlug,
    styleId,
    geojson,
    maskGeojson,
    landmarks,
    landmarkFilter,
    showLandmarks,
    variant,
    hasSidebar,
    sidebarOpen,
  };

  const selectBarangayRef = useRef<(props: BarangayFeatureProperties | null, fly?: boolean) => void>(() => {});
  const syncCustomLayersRef = useRef<(map: maplibregl.Map, data: BarangayGeoJSON) => void>(() => {});
  const focusLandmarkRef = useRef<(lm: CivicLandmark) => void>(() => {});

  const barangayList = useMemo(() => {
    if (!geojson) return [];
    return geojson.features.map((f) => f.properties);
  }, [geojson]);

  const barangayBySlug = useMemo(() => {
    const m = new Map<string, BarangayFeatureProperties>();
    barangayList.forEach((b) => m.set(b.slug, b));
    return m;
  }, [barangayList]);

  const selectedBarangay = useMemo(() => {
    if (!activeSlug) return null;
    return barangayBySlug.get(activeSlug) ?? null;
  }, [activeSlug, barangayBySlug]);

  // Fetch local GeoJSON, municipal spotlight mask, and landmarks
  const fetchGeoData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [bRes, mRes, lRes] = await Promise.all([
        fetch('/data/santa-maria-barangays.geojson'),
        fetch('/data/santa-maria-mask.geojson'),
        fetch('/data/santa-maria-landmarks.json'),
      ]);
      if (!bRes.ok) throw new Error('Failed to load barangay boundaries');
      const bData = (await bRes.json()) as BarangayGeoJSON;
      const mData = mRes.ok ? ((await mRes.json()) as GeoJSON.FeatureCollection) : null;
      const lData = lRes.ok ? ((await lRes.json()) as CivicLandmark[]) : [];
      setGeojson(bData);
      setMaskGeojson(mData);
      setLandmarks(lData);
      onDataLoaded?.(bData.features.map((f) => f.properties));
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load map data');
    } finally {
      setLoadingData(false);
    }
  }, [onDataLoaded]);

  useEffect(() => {
    fetchGeoData();
  }, [fetchGeoData]);

  const handleFilterSelect = useCallback(
    (next: BarangayClassificationFilter) => {
      if (controlledFilter === undefined) {
        setInternalFilter(next);
      }
      onFilterChange?.(next);
    },
    [controlledFilter, onFilterChange]
  );

  const handleDistrictSelect = useCallback(
    (next: BarangayDistrictFilter) => {
      if (controlledDistrict === undefined) {
        setInternalDistrict(next);
      }
      onDistrictFilterChange?.(next);
    },
    [controlledDistrict, onDistrictFilterChange]
  );

  const selectBarangay = useCallback(
    (props: BarangayFeatureProperties | null, fly = true) => {
      setSelectedLandmark(null);
      if (controlledSlug === undefined) {
        setInternalSlug(props ? props.slug : null);
      }
      onSelectBarangay?.(props);

      const map = mapRef.current;
      if (map && mapReadyRef.current && props && fly) {
        const reduced = prefersReducedMotion();
        map.fitBounds(
          [
            [props.bbox[0], props.bbox[1]],
            [props.bbox[2], props.bbox[3]],
          ],
          {
            padding: {
              top: 64,
              bottom: 72,
              left: hasSidebar && sidebarOpen ? 290 : 48,
              right: 48,
            },
            maxZoom: 14.5,
            pitch: latestRef.current.is3D ? 52 : 0,
            bearing: latestRef.current.is3D ? -14 : 0,
            duration: reduced ? 0 : 850,
          }
        );
      }
    },
    [controlledSlug, hasSidebar, onSelectBarangay, sidebarOpen]
  );
  selectBarangayRef.current = selectBarangay;

  const resetMunicipalityView = useCallback(() => {
    const map = mapRef.current;
    const data = latestRef.current.geojson;
    if (!map || !data) return;
    const reduced = prefersReducedMotion();
    const bbox = data.metadata.bbox;
    map.fitBounds(
      [
        [bbox[0], bbox[1]],
        [bbox[2], bbox[3]],
      ],
      {
        padding: {
          top: 52,
          bottom: 48,
          left: hasSidebar && sidebarOpen ? 290 : 36,
          right: 36,
        },
        pitch: latestRef.current.is3D ? 48 : 0,
        bearing: latestRef.current.is3D ? -14 : 0,
        duration: reduced ? 0 : 850,
      }
    );
  }, [sidebarOpen]);

  const focusLandmark = useCallback((lm: CivicLandmark) => {
    setSelectedLandmark(lm);
    if (controlledSlug === undefined) {
      setInternalSlug(null);
    }
    onSelectBarangay?.(null);

    const map = mapRef.current;
    if (map && mapReadyRef.current) {
      const reduced = prefersReducedMotion();
      map.flyTo({
        center: lm.coordinates,
        zoom: 15.6,
        pitch: latestRef.current.is3D ? 56 : 0,
        bearing: latestRef.current.is3D ? -18 : 0,
        duration: reduced ? 0 : 950,
      });
    }
  }, [controlledSlug, onSelectBarangay]);
  focusLandmarkRef.current = focusLandmark;

  // Helper to attach/refresh Santa Maria GeoJSON sources & layers on any MapLibre style
  const syncCustomLayers = useCallback((map: maplibregl.Map, data: BarangayGeoJSON) => {
    const {
      metric: curMetric,
      is3D: cur3D,
      activeFilter: curFilter,
      activeDistrict: curDistrict,
      activeSlug: curSlug,
      styleId: curStyle,
      maskGeojson: curMask,
      landmarks: curLandmarks,
      landmarkFilter: curLmFilter,
      showLandmarks: curShowLm,
      variant: curVariant,
    } = latestRef.current;

    const centroidsGeoJson: GeoJSON.FeatureCollection<
      GeoJSON.Point,
      BarangayFeatureProperties & { labelText: string }
    > = {
      type: 'FeatureCollection',
      features: data.features.map((f) => ({
        type: 'Feature',
        id: f.id,
        properties: {
          ...f.properties,
          labelText: f.properties.name,
        },
        geometry: {
          type: 'Point',
          coordinates: [f.properties.centroidLng, f.properties.centroidLat],
        },
      })),
    };

    if (!map.getSource(SOURCE_BARANGAYS)) {
      map.addSource(SOURCE_BARANGAYS, {
        type: 'geojson',
        data: data as unknown as GeoJSON.FeatureCollection,
      });
    }

    if (!map.getSource(SOURCE_CENTROIDS)) {
      map.addSource(SOURCE_CENTROIDS, {
        type: 'geojson',
        data: centroidsGeoJson,
      });
    } else {
      const src = map.getSource(SOURCE_CENTROIDS) as maplibregl.GeoJSONSource;
      src.setData(centroidsGeoJson);
    }

    if (curMask && !map.getSource(SOURCE_MASK)) {
      map.addSource(SOURCE_MASK, {
        type: 'geojson',
        data: curMask,
      });
    }

    const filteredPois =
      curLmFilter === 'all'
        ? curLandmarks
        : curLandmarks.filter((lm) => lm.category === curLmFilter);
    const poisGeoJson = buildPoisGeoJson(filteredPois);

    if (curVariant === 'civic') {
      for (const cat of Object.keys(LANDMARK_STYLE) as LandmarkCategory[]) {
        const iconId = `pin-${cat}`;
        if (!map.hasImage(iconId)) {
          const img = createTeardropPinImage(cat);
          if (img) {
            map.addImage(iconId, img, { pixelRatio: 2 });
          }
        }
      }

      if (!map.getSource(SOURCE_POIS)) {
        map.addSource(SOURCE_POIS, {
          type: 'geojson',
          data: poisGeoJson,
        });
      } else {
        const poiSrc = map.getSource(SOURCE_POIS) as maplibregl.GeoJSONSource;
        poiSrc.setData(poisGeoJson);
      }
    }

    const layers = map.getStyle()?.layers || [];
    let firstSymbolId: string | undefined;
    for (const layer of layers) {
      if (
        layer.id.startsWith('barangay-') ||
        layer.id.startsWith('santa-maria-') ||
        layer.id.startsWith('poi-')
      ) {
        continue;
      }
      if (layer.type === 'symbol') {
        if (!firstSymbolId && layer.layout && 'text-field' in layer.layout) {
          firstSymbolId = layer.id;
        }
        // Hide noisy basemap text/POI clutter outside and inside so Santa Maria stays super clean
        map.setLayoutProperty(layer.id, 'visibility', 'none');
      }
    }

    const isDark = MAP_STYLES[curStyle].dark;
    const colorExpr = buildColorExpression(curMetric, curFilter, curDistrict, isDark);
    const heightExpr = buildExtrusionHeightExpression(curMetric, curFilter, curDistrict);

    // Gray out areas outside Santa Maria so the municipality stands out cleanly
    if (curMask && !map.getLayer(LAYER_OUTSIDE_MASK)) {
      map.addLayer(
        {
          id: LAYER_OUTSIDE_MASK,
          type: 'fill',
          source: SOURCE_MASK,
          filter: ['==', ['get', 'kind'], 'outside-mask'],
          paint: {
            'fill-color': isDark ? '#020617' : '#cbd5e1',
            'fill-opacity': isDark ? 0.78 : 0.74,
          },
        },
        firstSymbolId
      );
    }

    if (!map.getLayer(LAYER_FILL)) {
      map.addLayer(
        {
          id: LAYER_FILL,
          type: 'fill',
          source: SOURCE_BARANGAYS,
          layout: {
            visibility: cur3D ? 'none' : 'visible',
          },
          paint: {
            'fill-color': colorExpr,
            'fill-opacity': buildFillOpacityExpression(curFilter, curDistrict),
          },
        },
        firstSymbolId
      );
    }

    if (!map.getLayer(LAYER_EXTRUSION)) {
      map.addLayer(
        {
          id: LAYER_EXTRUSION,
          type: 'fill-extrusion',
          source: SOURCE_BARANGAYS,
          layout: {
            visibility: cur3D ? 'visible' : 'none',
          },
          paint: {
            'fill-extrusion-color': colorExpr,
            'fill-extrusion-height': heightExpr,
            'fill-extrusion-base': 0,
            'fill-extrusion-opacity': 0.86,
            'fill-extrusion-vertical-gradient': true,
          },
        },
        firstSymbolId
      );
    }

    if (!map.getLayer(LAYER_BORDER)) {
      map.addLayer(
        {
          id: LAYER_BORDER,
          type: 'line',
          source: SOURCE_BARANGAYS,
          paint: {
            'line-color': isDark ? 'rgba(226,232,240,0.45)' : 'rgba(255,255,255,0.9)',
            'line-width': [
              'case',
              ['boolean', ['feature-state', 'hover'], false],
              2.6,
              1.4,
            ],
          },
        },
        firstSymbolId
      );
    }

    if (!map.getLayer(LAYER_HALO)) {
      map.addLayer(
        {
          id: LAYER_HALO,
          type: 'line',
          source: SOURCE_BARANGAYS,
          paint: {
            'line-color': '#f77f00',
            'line-width': [
              'case',
              ['boolean', ['feature-state', 'selected'], false],
              3.5,
              0,
            ],
          },
        },
        firstSymbolId
      );
    }

    const hasGlyphs = Boolean(map.getStyle()?.glyphs);
    const labelTextFont: string[] = (() => {
      if (!isDark) return ['Noto Sans Bold'];
      const darkFontLayer = layers.find((l) => {
        if (l.type !== 'symbol' || !l.layout || !('text-font' in l.layout)) return false;
        const fonts = (l.layout as Record<string, unknown>)['text-font'];
        return Array.isArray(fonts) && !fonts.join(',').toLowerCase().includes('italic');
      });
      const darkFonts = darkFontLayer?.layout
        ? ((darkFontLayer.layout as Record<string, unknown>)['text-font'] as string[])
        : null;
      return darkFonts && darkFonts.length > 0 ? darkFonts : ['Open Sans Bold'];
    })();

    if (hasGlyphs && !map.getLayer(LAYER_LABELS)) {
      map.addLayer({
        id: LAYER_LABELS,
        type: 'symbol',
        source: SOURCE_CENTROIDS,
        layout: {
          'text-field': ['get', 'labelText'],
          'text-font': labelTextFont,
          'text-size': ['interpolate', ['linear'], ['zoom'], 11, 10.5, 14, 12.5],
          'text-allow-overlap': false,
          'text-padding': 10,
        },
        paint: {
          'text-color': isDark ? '#f8fafc' : '#0f172a',
          'text-halo-color': isDark ? '#0f172a' : '#ffffff',
          'text-halo-width': 2,
        },
      });
    }

    // Native WebGL Teardrop Map Pins + Zoom-Gated Labels (Homepage Civic Map)
    if (curVariant === 'civic' && map.getSource(SOURCE_POIS) && !map.getLayer(LAYER_POI_POINTS)) {
      const poiVis = curShowLm ? 'visible' : 'none';
      map.addLayer({
        id: LAYER_POI_POINTS,
        type: 'symbol',
        source: SOURCE_POIS,
        layout: {
          visibility: poiVis,
          'icon-image': ['get', 'iconId'],
          'icon-anchor': 'bottom',
          'icon-size': ['interpolate', ['linear'], ['zoom'], 11, 0.78, 14, 0.96, 16, 1.12],
          'icon-allow-overlap': ['step', ['zoom'], false, 14, true],
          'icon-padding': 2,
          'symbol-sort-key': ['get', 'priority'],
          ...(hasGlyphs
            ? {
                'text-field': ['step', ['zoom'], '', 14, ['get', 'name']],
                'text-font': labelTextFont,
                'text-size': ['interpolate', ['linear'], ['zoom'], 14, 10.5, 16, 12],
                'text-anchor': 'top',
                'text-offset': [0, 0.35],
                'text-max-width': 11,
                'text-optional': true,
                'text-padding': 2,
              }
            : {}),
        },
        ...(hasGlyphs
          ? {
              paint: {
                'text-color': isDark ? '#f8fafc' : '#0f172a',
                'text-halo-color': isDark ? '#0f172a' : '#ffffff',
                'text-halo-width': 2,
              },
            }
          : {}),
      });
    }

    // Re-apply selected feature state if any
    if (curSlug) {
      const found = data.features.find((f) => f.properties.slug === curSlug);
      if (found) {
        selectedIdRef.current = found.id;
        map.setFeatureState({ source: SOURCE_BARANGAYS, id: found.id }, { selected: true });
      }
    }
  }, []);
  syncCustomLayersRef.current = syncCustomLayers;

  // Initialize MapLibre instance
  useEffect(() => {
    if (!geojson || !containerRef.current || fallbackReason) return;
    if (!hasWebGLSupport()) {
      setFallbackReason('3D WebGL is disabled in this browser — showing interactive 2D boundary map.');
      return;
    }

    mapReadyRef.current = false;
    offlineTilesRef.current = false;
    setOfflineTiles(false);
    const initialPitch = latestRef.current.is3D ? 42 : 0;
    const initialBearing = latestRef.current.is3D ? -14 : 0;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: MAP_STYLES[latestRef.current.styleId].url,
        center: [120.978, 14.84],
        zoom: 12.1,
        pitch: initialPitch,
        bearing: initialBearing,
        maxPitch: 68,
        attributionControl: false,
        canvasContextAttributes: { antialias: true },
      });
    } catch {
      setFallbackReason('3D map initialization failed — showing interactive 2D boundary map.');
      return;
    }

    mapRef.current = map;
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');

    const handleMoveHover = (e: maplibregl.MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
      const feat = e.features?.[0];
      if (!feat || typeof feat.id !== 'number') return;
      map.getCanvas().style.cursor = 'pointer';

      if (hoveredIdRef.current !== null && hoveredIdRef.current !== feat.id) {
        map.setFeatureState(
          { source: SOURCE_BARANGAYS, id: hoveredIdRef.current },
          { hover: false }
        );
      }
      hoveredIdRef.current = feat.id;
      map.setFeatureState({ source: SOURCE_BARANGAYS, id: feat.id }, { hover: true });

      const props = feat.properties as unknown as BarangayFeatureProperties;
      if (props?.slug) {
        setHoveredBarangay({
          ...props,
          population2020: Number(props.population2020),
          populationShare: Number(props.populationShare),
          populationRank: Number(props.populationRank),
          areaKm2: Number(props.areaKm2),
          densityPerKm2: Number(props.densityPerKm2),
          centroidLng: Number(props.centroidLng),
          centroidLat: Number(props.centroidLat),
        });
      }
    };

    const handleLeaveHover = () => {
      map.getCanvas().style.cursor = '';
      if (hoveredIdRef.current !== null) {
        map.setFeatureState(
          { source: SOURCE_BARANGAYS, id: hoveredIdRef.current },
          { hover: false }
        );
        hoveredIdRef.current = null;
      }
      setHoveredBarangay(null);
    };

    const handlePolygonClick = (e: maplibregl.MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
      if (latestRef.current.variant === 'civic' && latestRef.current.showLandmarks) {
        if (map.getLayer(LAYER_POI_POINTS)) {
          const hitPois = map.queryRenderedFeatures(e.point, { layers: [LAYER_POI_POINTS] });
          if (hitPois.length > 0) return;
        }
      }
      const feat = e.features?.[0];
      const slug = feat?.properties?.slug as string | undefined;
      if (!slug) return;
      const matched = geojson.features.find((f) => f.properties.slug === slug);
      if (matched) {
        selectBarangayRef.current(matched.properties, true);
      }
    };

    const handlePoiPointClick = (e: maplibregl.MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
      const id = e.features?.[0]?.properties?.id as string | undefined;
      if (!id) return;
      const found = latestRef.current.landmarks.find((lm) => lm.id === id);
      if (found) {
        focusLandmarkRef.current(found);
      }
    };

    map.on('load', () => {
      mapReadyRef.current = true;
      syncCustomLayersRef.current(map, geojson);

      const bbox = geojson.metadata.bbox;
      map.fitBounds(
        [
          [bbox[0], bbox[1]],
          [bbox[2], bbox[3]],
        ],
        {
          padding: {
            top: 52,
            bottom: 48,
            left:
              latestRef.current.hasSidebar &&
              typeof window !== 'undefined' &&
              window.innerWidth >= 1024
                ? 290
                : 36,
            right: 36,
          },
          pitch: latestRef.current.is3D ? 42 : 0,
          bearing: latestRef.current.is3D ? -14 : 0,
          duration: 0,
        }
      );

      for (const layerId of [LAYER_EXTRUSION, LAYER_FILL]) {
        map.on('mousemove', layerId, handleMoveHover);
        map.on('mouseleave', layerId, handleLeaveHover);
        map.on('click', layerId, handlePolygonClick);
      }

      map.on('click', LAYER_POI_POINTS, handlePoiPointClick);
      map.on('mouseenter', LAYER_POI_POINTS, () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', LAYER_POI_POINTS, () => {
        map.getCanvas().style.cursor = '';
      });
    });

    map.on('error', (evt: { error?: unknown }) => {
      if (!mapReadyRef.current && evt?.error && !offlineTilesRef.current) {
        offlineTilesRef.current = true;
        setOfflineTiles(true);
        map.setStyle(LOCAL_3D_STYLE);
        map.once('style.load', () => {
          mapReadyRef.current = true;
          syncCustomLayersRef.current(map, geojson);
        });
      }
    });

    return () => {
      mapReadyRef.current = false;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [geojson, fallbackReason, retryToken]);

  // Switch basemap style cleanly
  const handleStyleSwitch = useCallback(
    (nextStyle: MapStyleId) => {
      setStyleId(nextStyle);
      const map = mapRef.current;
      const data = latestRef.current.geojson;
      if (!map || !mapReadyRef.current || !data) return;
      offlineTilesRef.current = false;
      setOfflineTiles(false);
      map.setStyle(MAP_STYLES[nextStyle].url);
      map.once('style.load', () => {
        syncCustomLayers(map, data);
      });
    },
    [syncCustomLayers]
  );

  // Sync map basemap automatically when site theme changes
  useEffect(() => {
    if (prevThemeRef.current === theme) return;
    prevThemeRef.current = theme;
    const nextStyle: MapStyleId = theme === 'dark' ? 'dark' : 'positron';
    if (mapReadyRef.current) {
      handleStyleSwitch(nextStyle);
    } else {
      setStyleId(nextStyle);
    }
  }, [theme, handleStyleSwitch]);

  // Sync metric, 3D/2D mode, and classification filter updates
  useEffect(() => {
    const map = mapRef.current;
    const data = geojson;
    if (!map || !mapReadyRef.current || !data) return;

    const isDark = MAP_STYLES[styleId].dark;
    const colorExpr = buildColorExpression(metric, activeFilter, activeDistrict, isDark);
    const heightExpr = buildExtrusionHeightExpression(metric, activeFilter, activeDistrict);

    if (map.getLayer(LAYER_EXTRUSION)) {
      map.setLayoutProperty(LAYER_EXTRUSION, 'visibility', is3D ? 'visible' : 'none');
      map.setPaintProperty(LAYER_EXTRUSION, 'fill-extrusion-color', colorExpr);
      map.setPaintProperty(LAYER_EXTRUSION, 'fill-extrusion-height', heightExpr);
      map.setPaintProperty(LAYER_EXTRUSION, 'fill-extrusion-opacity', 0.86);
    }

    if (map.getLayer(LAYER_FILL)) {
      map.setLayoutProperty(LAYER_FILL, 'visibility', is3D ? 'none' : 'visible');
      map.setPaintProperty(LAYER_FILL, 'fill-color', colorExpr);
      map.setPaintProperty(
        LAYER_FILL,
        'fill-opacity',
        buildFillOpacityExpression(activeFilter, activeDistrict)
      );
    }

    const src = map.getSource(SOURCE_CENTROIDS) as maplibregl.GeoJSONSource | undefined;
    if (src) {
      src.setData({
        type: 'FeatureCollection',
        features: data.features.map((f) => ({
          type: 'Feature',
          id: f.id,
          properties: {
            ...f.properties,
            labelText: f.properties.name,
          },
          geometry: {
            type: 'Point',
            coordinates: [f.properties.centroidLng, f.properties.centroidLat],
          },
        })),
      });
    }
  }, [metric, is3D, activeFilter, activeDistrict, styleId, geojson]);

  // Sync 3D/2D pitch animation
  const toggle3DMode = useCallback(() => {
    setIs3D((prev) => {
      const next = !prev;
      const map = mapRef.current;
      if (map && mapReadyRef.current) {
        map.easeTo({
          pitch: next ? 48 : 0,
          bearing: next ? -14 : 0,
          duration: prefersReducedMotion() ? 0 : 650,
        });
      }
      return next;
    });
  }, []);
  syncCustomLayersRef.current = syncCustomLayers;

  // Sync external selectedSlug (e.g. clicking a row in Statistics table)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current || !geojson) return;

    if (selectedIdRef.current !== null) {
      map.setFeatureState(
        { source: SOURCE_BARANGAYS, id: selectedIdRef.current },
        { selected: false }
      );
      selectedIdRef.current = null;
    }

    if (activeSlug) {
      const feat = geojson.features.find((f) => f.properties.slug === activeSlug);
      if (feat) {
        selectedIdRef.current = feat.id;
        map.setFeatureState(
          { source: SOURCE_BARANGAYS, id: feat.id },
          { selected: true }
        );
        if (controlledSlug !== undefined) {
          const reduced = prefersReducedMotion();
          map.fitBounds(
            [
              [feat.properties.bbox[0], feat.properties.bbox[1]],
              [feat.properties.bbox[2], feat.properties.bbox[3]],
            ],
            {
              padding: {
              top: 64,
              bottom: 72,
              left: hasSidebar && sidebarOpen ? 290 : 48,
              right: 48,
            },
              maxZoom: 14.5,
              pitch: latestRef.current.is3D ? 52 : 0,
              bearing: latestRef.current.is3D ? -14 : 0,
              duration: reduced ? 0 : 850,
            }
          );
        }
      }
    }
  }, [activeSlug, controlledSlug, geojson, sidebarOpen]);

  // Sync WebGL teardrop POI layers when landmarks, filter, or Pins toggle changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current || variant !== 'civic') return;

    const vis = showLandmarks ? 'visible' : 'none';
    if (map.getLayer(LAYER_POI_POINTS)) {
      map.setLayoutProperty(LAYER_POI_POINTS, 'visibility', vis);
    }

    const src = map.getSource(SOURCE_POIS) as maplibregl.GeoJSONSource | undefined;
    if (src) {
      const filtered =
        landmarkFilter === 'all'
          ? landmarks
          : landmarks.filter((lm) => lm.category === landmarkFilter);
      src.setData(buildPoisGeoJson(filtered));
    }
  }, [landmarks, landmarkFilter, showLandmarks, variant]);

  // Standout pulsing DOM pin strictly for Municipal Hall (other 150+ POIs use WebGL clusters)
  useEffect(() => {
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const map = mapRef.current;
    if (
      !map ||
      variant !== 'civic' ||
      !showLandmarks ||
      landmarks.length === 0 ||
      fallbackReason ||
      (landmarkFilter !== 'all' && landmarkFilter !== 'government')
    ) {
      return;
    }

    const hall = landmarks.find((lm) => lm.id === 'municipal-hall');
    if (!hall) return;

    const st = LANDMARK_STYLE[hall.category];
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'sm-landmark-pin sm-landmark-pin--hall';
    el.setAttribute('aria-label', `${hall.name} (${hall.barangayName})`);
    el.title = hall.name;
    el.style.backgroundColor = st.bg;

    const icon = document.createElement('i');
    icon.className = `bi ${st.icon}`;
    el.appendChild(icon);

    el.addEventListener('click', (e) => {
      e.stopPropagation();
      focusLandmarkRef.current(hall);
    });

    const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
      .setLngLat(hall.coordinates)
      .addTo(map);
    markersRef.current.push(marker);

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
    };
  }, [landmarks, landmarkFilter, showLandmarks, fallbackReason, variant, geojson]);

  // Escape key & outside-click closes Inspector card or Filter popover
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (filterOpen) setFilterOpen(false);
        else if (selectedLandmark) setSelectedLandmark(null);
        else if (activeSlug) selectBarangay(null, false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (
        filterOpen &&
        filterMenuRef.current &&
        !filterMenuRef.current.contains(e.target as Node)
      ) {
        setFilterOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [activeSlug, filterOpen, selectedLandmark, selectBarangay]);

  const activeFilterCount =
    (activeFilter !== 'All' ? 1 : 0) +
    (variant === 'civic'
      ? landmarkFilter !== 'all'
        ? 1
        : 0
      : activeDistrict !== 'All'
        ? 1
        : 0);

  const filteredBarangays = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return barangayList
      .filter((b) => {
        if (activeFilter !== 'All' && b.classification !== activeFilter) return false;
        if (!q) return true;
        return (
          b.name.toLowerCase().includes(q) ||
          b.district.toLowerCase().includes(q) ||
          b.psgc.includes(q)
        );
      })
      .sort((a, b) =>
        metric === 'population'
          ? b.population2020 - a.population2020
          : metric === 'density'
            ? b.densityPerKm2 - a.densityPerKm2
            : a.name.localeCompare(b.name)
      );
  }, [barangayList, activeFilter, searchQuery, metric]);

  const filteredLandmarks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return landmarks.filter((l) => {
      if (landmarkFilter !== 'all' && l.category !== landmarkFilter) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.barangayName.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q) ||
        (l.kind || '').toLowerCase().includes(q)
      );
    });
  }, [landmarks, landmarkFilter, searchQuery]);

  const landmarkCounts = useMemo(() => {
    const counts: Record<LandmarkCategoryFilter, number> = {
      all: landmarks.length,
      government: 0,
      health: 0,
      'barangay-hall': 0,
      education: 0,
      establishment: 0,
    };
    for (const lm of landmarks) {
      counts[lm.category] = (counts[lm.category] || 0) + 1;
    }
    return counts;
  }, [landmarks]);

  if (loadingData) {
    return (
      <div
        className={`w-full ${heightClass} rounded-2xl bg-slate-100 dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800 animate-pulse flex flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-300`}
        role="status"
      >
        <div className="w-12 h-12 rounded-2xl bg-primary/10 dark:bg-blue-500/20 text-primary dark:text-blue-300 flex items-center justify-center text-2xl">
          <i className="bi bi-globe-asia-australia" />
        </div>
        <div className="text-sm font-semibold">Loading Santa Maria 3D Geo-Data...</div>
      </div>
    );
  }

  if (dataError || !geojson) {
    return (
      <div
        className={`w-full ${heightClass} rounded-2xl bg-slate-50 dark:bg-slate-900 border border-red-200 dark:border-red-900/50 flex flex-col items-center justify-center gap-3 p-6 text-center`}
      >
        <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/60 text-danger flex items-center justify-center text-2xl">
          <i className="bi bi-exclamation-triangle-fill" />
        </div>
        <h3 className="text-base font-bold text-site-text">Unable to Load Municipality Map</h3>
        <p className="text-sm text-site-text-muted max-w-md">{dataError}</p>
        <button
          type="button"
          onClick={fetchGeoData}
          className="px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-dark transition-colors"
        >
          Retry Loading Map
        </button>
      </div>
    );
  }

  const isDarkBasemap = (MAP_STYLES[styleId].dark || theme === 'dark') && !fallbackReason;
  const metricOptions: { id: MapMetricMode; label: string }[] =
    variant === 'civic'
      ? [
          { id: 'boundaries', label: 'Boundaries' },
          { id: 'population', label: '3D Pop' },
        ]
      : [
          { id: 'population', label: 'Population' },
          { id: 'density', label: 'Density' },
          { id: 'boundaries', label: 'Urban/Rural' },
          { id: 'district', label: 'Districts' },
        ];

  return (
    <div
      className={`relative w-full ${heightClass} rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-950 select-none`}
    >
      {/* Map Canvas or Accessible SVG Fallback */}
      {fallbackReason ? (
        <SvgBarangayFallback
          geojson={geojson}
          metric={metric}
          selectedSlug={activeSlug}
          filterClassification={activeFilter}
          onSelect={(props) => selectBarangay(props, false)}
          reason={fallbackReason}
          onRetry={() => {
            setFallbackReason(null);
            setRetryToken((n) => n + 1);
          }}
        />
      ) : (
        <div ref={containerRef} className="w-full h-full" aria-label="Interactive 3D map of Santa Maria, Bulacan" />
      )}

      {/* Unified Non-Overlapping Top Control Row */}
      <div
        className={`absolute top-3 left-3 right-3 z-20 pointer-events-none flex flex-wrap items-start justify-between gap-2 ${
          hasSidebar && sidebarOpen ? 'lg:left-[284px]' : ''
        }`}
      >
        {hasSidebar && !sidebarOpen ? (
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open 24 Barangays directory"
            className="pointer-events-auto inline-flex items-center gap-2 px-3 py-2 min-h-[40px] rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-gray-200/90 dark:border-slate-700/90 shadow-md text-xs font-semibold text-site-text hover:border-primary/50 hover:text-primary dark:hover:text-blue-400 transition-all"
          >
            <i className="bi bi-list-ul text-primary dark:text-blue-400" />
            <span>Explore 24 Barangays</span>
          </button>
        ) : (
          <div className="hidden lg:block" />
        )}

        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 ml-auto">
          {/* Metric Switcher */}
          <div
            className="inline-flex items-center p-1 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-gray-200/90 dark:border-slate-700/90 shadow-md"
            role="group"
            aria-label="Map layer metric"
          >
            {metricOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMetric(opt.id)}
                className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors ${
                  metric === opt.id
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* 3D / 2D + Optional Civic Controls */}
          {!fallbackReason && (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-gray-200/90 dark:border-slate-700/90 shadow-md">
              <button
                type="button"
                onClick={toggle3DMode}
                aria-label={is3D ? 'Switch to 2D flat view' : 'Switch to 3D tilted view'}
                title={is3D ? 'Switch to 2D' : 'Switch to 3D'}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  is3D
                    ? 'bg-accent text-white shadow-xs'
                    : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700'
                }`}
              >
                {is3D ? '3D' : '2D'}
              </button>

              {variant === 'civic' && (
                <>
                  <div className="hidden sm:block h-4 w-px bg-gray-200 dark:bg-slate-700" />
                  <button
                    type="button"
                    onClick={() =>
                      handleStyleSwitch(styleId === 'dark' ? 'positron' : 'dark')
                    }
                    aria-label={styleId === 'dark' ? 'Switch to light map' : 'Switch to dark map'}
                    title={styleId === 'dark' ? 'Light map' : 'Dark map'}
                    className={`hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      styleId === 'dark' && !offlineTiles
                        ? 'bg-slate-900 dark:bg-slate-800 text-white'
                        : 'text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <i className={`bi ${styleId === 'dark' ? 'bi-sun-fill' : 'bi-moon-stars-fill'}`} />
                    <span className="hidden md:inline">{styleId === 'dark' ? 'Light' : 'Dark'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLandmarks((v) => !v)}
                    aria-label={showLandmarks ? 'Hide civic landmarks' : 'Show civic landmarks'}
                    title={showLandmarks ? 'Hide landmark pins' : 'Show landmark pins'}
                    className={`px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1 ${
                      showLandmarks
                        ? 'bg-primary/10 dark:bg-blue-500/20 text-primary dark:text-blue-300'
                        : 'text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <i className="bi bi-pin-map-fill" />
                    <span className="hidden md:inline">Pins</span>
                  </button>
                </>
              )}
            </div>
          )}

          {/* Map Filter Dropdown Button + Popover */}
          <div ref={filterMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setFilterOpen((o) => !o)}
              aria-expanded={filterOpen}
              aria-haspopup="true"
              aria-label="Filter map items"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border backdrop-blur-md shadow-md text-xs font-semibold transition-all ${
                filterOpen || activeFilterCount > 0
                  ? 'bg-primary text-white border-primary'
                  : 'bg-white/95 dark:bg-slate-900/95 text-gray-700 dark:text-slate-200 border-gray-200/90 dark:border-slate-700/90 hover:border-primary/40 hover:text-primary dark:hover:text-blue-400'
              }`}
            >
              <i className="bi bi-sliders2 text-xs" />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-white/25 text-white">
                  {activeFilterCount}
                </span>
              )}
              <i
                className={`bi bi-chevron-down text-[10px] transition-transform duration-150 ${
                  filterOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {filterOpen && (
              <div
                role="dialog"
                aria-label="Map filter options"
                className="absolute right-0 mt-2 w-72 rounded-2xl bg-white/[0.98] dark:bg-slate-900/[0.98] backdrop-blur-md border border-gray-200/90 dark:border-slate-700/90 shadow-xl p-3.5 z-40 text-site-text space-y-3"
              >
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-site-text-muted mb-1.5">
                    Barangay Classification
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['All', 'Urban', 'Rural'] as const).map((cls) => (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => handleFilterSelect(cls)}
                        className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition-colors ${
                          activeFilter === cls
                            ? 'bg-primary text-white border-primary shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-primary/40'
                        }`}
                      >
                        {cls}
                      </button>
                    ))}
                  </div>
                </div>

                {variant === 'civic' ? (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-site-text-muted mb-1.5">
                      Establishment Pins
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setLandmarkFilter('all');
                          if (!showLandmarks) setShowLandmarks(true);
                        }}
                        className={`py-1.5 px-2.5 rounded-xl text-xs font-semibold border text-left transition-colors ${
                          landmarkFilter === 'all'
                            ? 'bg-primary text-white border-primary shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-primary/40'
                        }`}
                      >
                        All ({landmarkCounts.all})
                      </button>
                      {(
                        [
                          'government',
                          'health',
                          'barangay-hall',
                          'education',
                          'establishment',
                        ] as LandmarkCategory[]
                      ).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setLandmarkFilter(cat);
                            if (!showLandmarks) setShowLandmarks(true);
                          }}
                          className={`py-1.5 px-2.5 rounded-xl text-xs font-semibold border text-left transition-colors inline-flex items-center gap-1.5 ${
                            landmarkFilter === cat
                              ? 'text-white border-transparent shadow-xs'
                              : 'bg-slate-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-primary/40'
                          }`}
                          style={
                            landmarkFilter === cat
                              ? { backgroundColor: LANDMARK_STYLE[cat].bg }
                              : undefined
                          }
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{
                              backgroundColor:
                                landmarkFilter === cat
                                  ? '#ffffff'
                                  : LANDMARK_STYLE[cat].bg,
                            }}
                          />
                          <span className="truncate">
                            {LANDMARK_STYLE[cat].short} ({landmarkCounts[cat]})
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-site-text-muted mb-1.5">
                      District
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {DISTRICT_OPTIONS.map((dist) => (
                        <button
                          key={dist}
                          type="button"
                          onClick={() => handleDistrictSelect(dist)}
                          className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition-colors ${
                            activeDistrict === dist
                              ? 'bg-primary text-white border-primary shadow-xs'
                              : 'bg-slate-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-primary/40'
                          }`}
                        >
                          {dist}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeFilterCount > 0 && (
                  <div className="pt-2 border-t border-gray-100 dark:border-slate-800 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        handleFilterSelect('All');
                        handleDistrictSelect('All');
                        setLandmarkFilter('all');
                      }}
                      className="text-xs font-semibold text-primary dark:text-blue-400 hover:underline"
                    >
                      Reset filters
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Zoom & Reset Controls */}
          {!fallbackReason && (
            <div className="inline-flex items-center p-1 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-gray-200/90 dark:border-slate-700/90 shadow-md">
              <button
                type="button"
                onClick={() => mapRef.current?.zoomIn({ duration: 300 })}
                aria-label="Zoom in"
                title="Zoom in"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              >
                <i className="bi bi-plus-lg text-xs" />
              </button>
              <button
                type="button"
                onClick={() => mapRef.current?.zoomOut({ duration: 300 })}
                aria-label="Zoom out"
                title="Zoom out"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              >
                <i className="bi bi-dash-lg text-xs" />
              </button>
              <button
                type="button"
                onClick={resetMunicipalityView}
                aria-label="Reset full municipality view"
                title="Reset full municipality view"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-primary dark:text-blue-400 hover:bg-primary/10 dark:hover:bg-blue-500/20 transition-colors"
              >
                <i className="bi bi-arrows-fullscreen text-xs" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Floating Glassmorphic Left Directory Panel (Civic map only) */}
      {hasSidebar && sidebarOpen && (
        <aside
          aria-label="Santa Maria Barangays and Landmarks Directory"
          className="absolute top-3 left-3 bottom-3 z-30 w-[calc(100%-1.5rem)] max-w-[260px] rounded-2xl bg-white/[0.98] dark:bg-slate-900/[0.98] backdrop-blur-md border border-gray-200/90 dark:border-slate-700/90 shadow-lg flex flex-col overflow-hidden"
        >
          <div className="p-3 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-primary dark:text-blue-400 flex items-center gap-1.5">
                <i className="bi bi-compass-fill" />
                <span>Santa Maria, Bulacan</span>
              </div>
              <div className="text-[11px] text-site-text-muted">
                24 Barangays • 289,820 Pop (PSA 2020)
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Collapse barangay directory"
              className="w-8 h-8 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 flex items-center justify-center text-gray-500 dark:text-slate-400 hover:text-site-text transition-colors"
            >
              <i className="bi bi-x-lg text-xs" />
            </button>
          </div>

          {/* Search Input */}
          <div className="p-2.5 border-b border-gray-100 dark:border-slate-800 space-y-2">
            <div className="relative">
              <i className="bi bi-search absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 dark:text-slate-500" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search barangay or landmark..."
                aria-label="Search barangay or landmark"
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-site-text placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {variant === 'civic' && (
              <div className="grid grid-cols-2 gap-1 p-0.5 bg-gray-100 dark:bg-slate-800 rounded-lg text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setSidebarTab('barangays')}
                  className={`py-1 rounded-md transition-colors ${
                    sidebarTab === 'barangays'
                      ? 'bg-white dark:bg-slate-700 text-primary dark:text-blue-300 shadow-xs'
                      : 'text-gray-600 dark:text-slate-300 hover:text-site-text'
                  }`}
                >
                  Barangays (24)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSidebarTab('landmarks');
                    if (!showLandmarks) setShowLandmarks(true);
                  }}
                  className={`py-1 rounded-md transition-colors ${
                    sidebarTab === 'landmarks'
                      ? 'bg-white dark:bg-slate-700 text-primary dark:text-blue-300 shadow-xs'
                      : 'text-gray-600 dark:text-slate-300 hover:text-site-text'
                  }`}
                >
                  Places ({landmarks.length})
                </button>
              </div>
            )}

            {sidebarTab === 'landmarks' && (
              <div className="flex flex-wrap items-center gap-1 text-[10px] font-semibold">
                <button
                  type="button"
                  onClick={() => setLandmarkFilter('all')}
                  className={`py-1 px-2 rounded-lg border transition-colors ${
                    landmarkFilter === 'all'
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-primary/40'
                  }`}
                >
                  All ({landmarkCounts.all})
                </button>
                {(
                  ['government', 'health', 'barangay-hall', 'education', 'establishment'] as LandmarkCategory[]
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setLandmarkFilter(cat);
                      if (!showLandmarks) setShowLandmarks(true);
                    }}
                    className={`py-1 px-2 rounded-lg border transition-colors inline-flex items-center gap-1 ${
                      landmarkFilter === cat
                        ? 'text-white border-transparent'
                        : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-primary/40'
                    }`}
                    style={
                      landmarkFilter === cat
                        ? { backgroundColor: LANDMARK_STYLE[cat].bg }
                        : undefined
                    }
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor:
                          landmarkFilter === cat ? '#ffffff' : LANDMARK_STYLE[cat].bg,
                      }}
                    />
                    <span>
                      {LANDMARK_STYLE[cat].short} ({landmarkCounts[cat]})
                    </span>
                  </button>
                ))}
              </div>
            )}

            {sidebarTab === 'barangays' && (
              <div className="flex items-center gap-1 text-[11px] font-semibold">
                {(['All', 'Urban', 'Rural'] as const).map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => handleFilterSelect(cls)}
                    className={`flex-1 py-1 px-2 rounded-lg border transition-colors ${
                      activeFilter === cls
                        ? 'bg-primary text-white border-primary'
                        : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-primary/40'
                    }`}
                  >
                    {cls === 'All' ? 'All (24)' : `${cls} (12)`}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Scrollable List */}
          <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
            {sidebarTab === 'barangays' ? (
              filteredBarangays.length > 0 ? (
                filteredBarangays.map((b) => {
                  const isActive = activeSlug === b.slug;
                  return (
                    <button
                      key={b.slug}
                      type="button"
                      onClick={() => {
                        selectBarangay(b, true);
                        if (typeof window !== 'undefined' && window.innerWidth < 768) {
                          setSidebarOpen(false);
                        }
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-xl transition-all flex items-center justify-between gap-2 ${
                        isActive
                          ? 'bg-primary/10 dark:bg-blue-500/20 ring-1 ring-primary/40 text-primary dark:text-blue-300'
                          : 'hover:bg-gray-100/80 dark:hover:bg-slate-800 text-site-text'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{b.name}</div>
                        <div className="text-[10px] text-site-text-muted flex items-center gap-1.5 mt-0.5">
                          <span
                            className={`inline-block w-1.5 h-1.5 rounded-full ${
                              b.classification === 'Urban' ? 'bg-primary' : 'bg-emerald-600'
                            }`}
                          />
                          <span>{b.classification}</span>
                          <span>•</span>
                          <span>{b.district}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-bold tabular-nums">
                          {metric === 'density'
                            ? `${b.densityPerKm2.toLocaleString()}`
                            : b.population2020.toLocaleString()}
                        </div>
                        <div className="text-[10px] text-site-text-muted">
                          {metric === 'density' ? '/km²' : `${b.populationShare}%`}
                        </div>
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="py-8 px-4 text-center space-y-2">
                  <i className="bi bi-search text-2xl text-gray-300 block" />
                  <p className="text-xs text-site-text-muted">No barangays match &ldquo;{searchQuery}&rdquo;</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      handleFilterSelect('All');
                    }}
                    className="px-3 py-1 rounded-lg bg-primary/10 text-primary text-xs font-semibold hover:bg-primary/20"
                  >
                    Clear filters
                  </button>
                </div>
              )
            ) : filteredLandmarks.length > 0 ? (
              filteredLandmarks.map((lm) => {
                const st = LANDMARK_STYLE[lm.category];
                const isActive = selectedLandmark?.id === lm.id;
                return (
                  <button
                    key={lm.id}
                    type="button"
                    onClick={() => {
                      focusLandmark(lm);
                      if (typeof window !== 'undefined' && window.innerWidth < 768) {
                        setSidebarOpen(false);
                      }
                    }}
                      className={`w-full text-left px-2.5 py-2 rounded-xl transition-all flex items-start gap-2.5 ${
                        isActive
                          ? 'bg-primary/10 dark:bg-blue-500/20 ring-1 ring-primary/40 text-primary dark:text-blue-300'
                          : 'hover:bg-gray-100/80 dark:hover:bg-slate-800 text-site-text'
                      }`}
                  >
                    <span
                      className="w-7 h-7 rounded-lg text-white flex items-center justify-center text-xs shrink-0 mt-0.5"
                      style={{ backgroundColor: st.bg }}
                    >
                      <i className={`bi ${st.icon}`} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold leading-snug">{lm.name}</div>
                      <div className="text-[10px] text-site-text-muted truncate mt-0.5">
                        Brgy. {lm.barangayName}
                      </div>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="py-8 px-4 text-center space-y-2">
                <p className="text-xs text-site-text-muted">No landmarks found.</p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="px-3 py-1 rounded-lg bg-primary/10 text-primary text-xs font-semibold"
                >
                  Clear search
                </button>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Live Hover Preview Pill */}
      {hoveredBarangay && (
        <div
          className={`hidden md:flex absolute bottom-14 ${
            hasSidebar && sidebarOpen ? 'left-[calc(50%+130px)]' : 'left-1/2'
          } -translate-x-1/2 z-20 pointer-events-none items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-slate-900/90 text-white backdrop-blur-md shadow-lg text-xs`}
          role="status"
        >
          <span className="font-bold">Brgy. {hoveredBarangay.name}</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
              hoveredBarangay.classification === 'Urban'
                ? 'bg-blue-500/30 text-blue-200'
                : 'bg-emerald-500/30 text-emerald-200'
            }`}
          >
            {hoveredBarangay.classification}
          </span>
          <span className="text-slate-300 tabular-nums">
            {hoveredBarangay.population2020.toLocaleString()} pop
          </span>
          <span className="text-slate-400 tabular-nums">
            {hoveredBarangay.densityPerKm2.toLocaleString()}/km²
          </span>
        </div>
      )}

      {/* Selected Barangay Inspector Card */}
      {selectedBarangay && !selectedLandmark && (
        <div
          className={`absolute bottom-4 right-3 z-20 w-[calc(100%-1.5rem)] sm:w-80 rounded-2xl p-4 shadow-xl border backdrop-blur-md ${
            isDarkBasemap
              ? 'bg-slate-900/92 border-slate-700 text-white'
              : 'bg-white/95 border-gray-200/90 text-site-text'
          }`}
          role="region"
          aria-label={`Details for Barangay ${selectedBarangay.name}`}
        >
          <div className="flex items-start justify-between gap-2 mb-2.5">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3
                  className={`text-base font-bold leading-tight ${
                    isDarkBasemap ? 'text-white' : 'text-site-text'
                  }`}
                >
                  Brgy. {selectedBarangay.name}
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    selectedBarangay.classification === 'Urban'
                      ? isDarkBasemap
                        ? 'bg-blue-500/20 text-blue-300'
                        : 'bg-primary/15 text-primary'
                      : isDarkBasemap
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-emerald-500/15 text-emerald-600'
                  }`}
                >
                  {selectedBarangay.classification}
                </span>
              </div>
              <p
                className={`text-[11px] mt-0.5 ${
                  isDarkBasemap ? 'text-slate-400' : 'text-site-text-muted'
                }`}
              >
                {selectedBarangay.district} District • PSGC {selectedBarangay.psgc}
              </p>
            </div>
            <button
              type="button"
              onClick={() => selectBarangay(null, false)}
              aria-label="Close barangay details"
              className="w-7 h-7 rounded-lg hover:bg-gray-500/15 flex items-center justify-center text-gray-400 hover:text-current transition-colors"
            >
              <i className="bi bi-x-lg text-xs" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-3">
            <div
              className={`p-2 rounded-xl ${
                isDarkBasemap ? 'bg-slate-800/80' : 'bg-slate-50'
              }`}
            >
              <div className="text-[10px] uppercase tracking-wide opacity-70">Population</div>
              <div className="text-sm font-extrabold tabular-nums">
                {selectedBarangay.population2020.toLocaleString()}
              </div>
            </div>
            <div
              className={`p-2 rounded-xl ${
                isDarkBasemap ? 'bg-slate-800/80' : 'bg-slate-50'
              }`}
            >
              <div className="text-[10px] uppercase tracking-wide opacity-70">Land Area</div>
              <div className="text-sm font-extrabold tabular-nums">
                {selectedBarangay.areaKm2} km²
              </div>
            </div>
            <div
              className={`p-2 rounded-xl ${
                isDarkBasemap ? 'bg-slate-800/80' : 'bg-slate-50'
              }`}
            >
              <div className="text-[10px] uppercase tracking-wide opacity-70">Density</div>
              <div className="text-sm font-extrabold tabular-nums">
                {selectedBarangay.densityPerKm2.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Municipal Share Progress */}
          <div className="mb-3">
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="opacity-75">
                Share of Santa Maria (#{selectedBarangay.populationRank} of 24)
              </span>
              <span className="font-bold tabular-nums">{selectedBarangay.populationShare}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-gray-200/70 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                style={{ width: `${Math.min(100, selectedBarangay.populationShare * 6)}%` }}
              />
            </div>
          </div>

          {variant === 'statistics' && (
            <div
              className={`mb-3 px-2.5 py-1.5 rounded-lg text-[11px] flex items-center justify-between ${
                isDarkBasemap ? 'bg-slate-800/70 text-slate-300' : 'bg-blue-50/70 text-slate-700'
              }`}
            >
              <span>vs Municipal Avg ({MUNICIPAL_AVG_POP.toLocaleString()})</span>
              <span
                className={`font-bold ${
                  selectedBarangay.population2020 >= MUNICIPAL_AVG_POP
                    ? isDarkBasemap
                      ? 'text-blue-400'
                      : 'text-primary'
                    : isDarkBasemap
                      ? 'text-emerald-400'
                      : 'text-emerald-600'
                }`}
              >
                {selectedBarangay.population2020 >= MUNICIPAL_AVG_POP ? '+' : ''}
                {Math.round(
                  ((selectedBarangay.population2020 - MUNICIPAL_AVG_POP) / MUNICIPAL_AVG_POP) *
                    100
                )}
                %
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-200/50 text-xs">
            <a
              href={`https://www.google.com/maps/search/?api=1&query=Barangay+${encodeURIComponent(
                selectedBarangay.name
              )}+Santa+Maria+Bulacan`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary text-white font-semibold hover:bg-primary-dark transition-colors"
            >
              <i className="bi bi-compass" />
              <span>Directions</span>
            </a>
          </div>
        </div>
      )}

      {/* Selected Landmark Inspector Card */}
      {selectedLandmark && (
        <div
          className={`absolute bottom-4 right-3 z-20 w-[calc(100%-1.5rem)] sm:w-80 rounded-2xl p-4 shadow-xl border backdrop-blur-md ${
            isDarkBasemap
              ? 'bg-slate-900/92 border-slate-700 text-white'
              : 'bg-white/95 border-gray-200/90 text-site-text'
          }`}
          role="region"
          aria-label={`Details for ${selectedLandmark.name}`}
        >
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-start gap-2.5">
              <span
                className="w-8 h-8 rounded-xl text-white flex items-center justify-center text-sm shrink-0"
                style={{ backgroundColor: LANDMARK_STYLE[selectedLandmark.category].bg }}
              >
                <i className={`bi ${LANDMARK_STYLE[selectedLandmark.category].icon}`} />
              </span>
              <div>
                <h3
                  className={`text-sm font-bold leading-snug ${
                    isDarkBasemap ? 'text-white' : 'text-site-text'
                  }`}
                >
                  {selectedLandmark.name}
                </h3>
                <p
                  className={`text-[11px] ${
                    isDarkBasemap ? 'text-slate-400' : 'text-site-text-muted'
                  }`}
                >
                  {LANDMARK_STYLE[selectedLandmark.category].label} • Brgy.{' '}
                  {selectedLandmark.barangayName}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedLandmark(null)}
              aria-label="Close landmark details"
              className="w-7 h-7 rounded-lg hover:bg-gray-500/15 flex items-center justify-center text-gray-400 hover:text-current"
            >
              <i className="bi bi-x-lg text-xs" />
            </button>
          </div>

          <p
            className={`text-xs leading-relaxed mb-2.5 ${
              isDarkBasemap ? 'text-slate-300' : 'text-site-text-light'
            }`}
          >
            {selectedLandmark.description}
          </p>
          <p
            className={`text-[11px] mb-3 flex items-start gap-1.5 ${
              isDarkBasemap ? 'text-slate-400' : 'text-site-text-muted'
            }`}
          >
            <i className="bi bi-geo-alt shrink-0 mt-0.5" />
            <span>{selectedLandmark.address}</span>
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-200/50 text-xs">
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                selectedLandmark.name + ' Santa Maria Bulacan'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary text-white font-semibold hover:bg-primary-dark transition-colors"
            >
              <i className="bi bi-compass" />
              <span>Directions</span>
            </a>
          </div>
        </div>
      )}

      {/* Compact Dynamic Legend */}
      <div
        className={`${
          selectedBarangay || selectedLandmark ? 'hidden xl:flex' : 'hidden sm:flex'
        } absolute bottom-3 ${
          hasSidebar && sidebarOpen ? 'left-[284px]' : 'left-3'
        } z-10 items-center gap-3 px-3 py-2 rounded-xl border backdrop-blur-md shadow-sm text-[11px] transition-all ${
          isDarkBasemap && !offlineTiles
            ? 'bg-slate-900/90 border-slate-700 text-slate-200'
            : 'bg-white/92 border-gray-200/90 text-site-text'
        }`}
      >
        {metric === 'boundaries' && (
          <>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#1d4ed8]" /> Urban (12)
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#06a77d]" /> Rural (12)
            </span>
          </>
        )}
        {metric === 'population' && (
          <div className="flex items-center gap-2">
            <span className="font-semibold">2020 Pop:</span>
            <span>2k</span>
            <span className="w-20 h-2 rounded-full bg-gradient-to-r from-[#bfdbfe] via-[#0032a0] to-[#f77f00]" />
            <span>41k+</span>
          </div>
        )}
        {metric === 'density' && (
          <div className="flex items-center gap-2">
            <span className="font-semibold">Density (/km²):</span>
            <span>1k</span>
            <span className="w-20 h-2 rounded-full bg-gradient-to-r from-[#a7f3d0] via-[#0ea5e9] to-[#e11d48]" />
            <span>9.2k</span>
          </div>
        )}
        {metric === 'district' && (
          <div className="flex items-center gap-2.5 font-semibold">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#0032a0]" /> Downtown
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#0ea5e9]" /> North
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#06a77d]" /> East
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#f77f00]" /> West
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#8b5cf6]" /> South
            </span>
          </div>
        )}
        {variant === 'statistics' && (
          <span className="opacity-65 hidden xl:inline">
            • Avg {MUNICIPAL_AVG_DENSITY.toLocaleString()}/km²
          </span>
        )}
        {offlineTiles && (
          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
            3D Local Mode
          </span>
        )}
      </div>
    </div>
  );
}
