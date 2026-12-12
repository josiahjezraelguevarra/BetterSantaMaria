export type MapMetricMode = 'boundaries' | 'population' | 'density' | 'district';

export type MapStyleId = 'liberty' | 'positron' | 'dark';

export type MapVariant = 'civic' | 'statistics';

export type BarangayClassificationFilter = 'All' | 'Urban' | 'Rural';

export type BarangayDistrictFilter =
  | 'All'
  | 'Downtown'
  | 'North'
  | 'East'
  | 'West'
  | 'South';

export type LandmarkCategory =
  | 'government'
  | 'health'
  | 'barangay-hall'
  | 'education'
  | 'establishment';

export type LandmarkCategoryFilter = 'all' | LandmarkCategory;

export interface BarangayFeatureProperties {
  featureId: number;
  slug: string;
  name: string;
  psgc: string;
  classification: 'Urban' | 'Rural';
  district: 'Downtown' | 'North' | 'South' | 'East' | 'West';
  population2020: number;
  populationShare: number;
  populationRank: number;
  areaKm2: number;
  densityPerKm2: number;
  centroidLng: number;
  centroidLat: number;
  bbox: [number, number, number, number];
  zipCode: string;
}

export interface BarangayFeature {
  type: 'Feature';
  id: number;
  properties: BarangayFeatureProperties;
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: number[][][] | number[][][][];
  };
}

export interface BarangayGeoJSON {
  type: 'FeatureCollection';
  metadata: {
    municipality: string;
    province: string;
    region: string;
    psgc: string;
    totalPopulation2020: number;
    landAreaKm2: number;
    barangayCount: number;
    bbox: [number, number, number, number];
    source: string;
  };
  features: BarangayFeature[];
}

export interface CivicLandmark {
  id: string;
  name: string;
  category: LandmarkCategory;
  kind?: string;
  barangaySlug: string;
  barangayName: string;
  address: string;
  description: string;
  coordinates: [number, number];
  phone?: string;
  serviceUrl?: string;
}

export interface SantaMariaMapProps {
  variant: MapVariant;
  heightClass?: string;
  initialMetric?: MapMetricMode;
  selectedSlug?: string | null;
  filterClassification?: BarangayClassificationFilter;
  filterDistrict?: BarangayDistrictFilter;
  onSelectBarangay?: (barangay: BarangayFeatureProperties | null) => void;
  onFilterChange?: (classification: BarangayClassificationFilter) => void;
  onDistrictFilterChange?: (district: BarangayDistrictFilter) => void;
  onDataLoaded?: (barangays: BarangayFeatureProperties[]) => void;
}
