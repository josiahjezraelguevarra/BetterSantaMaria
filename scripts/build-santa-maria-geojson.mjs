import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const ZIP_URL =
  'https://github.com/faeldon/philippines-json-maps/releases/download/v1.1.1/geojson-medres.zip';

const BARANGAY_DATASET = [
  { name: 'Bagbaguin', slug: 'bagbaguin', classification: 'Urban', district: 'Downtown', population2020: 7839, areaKm2: 7.64, densityPerKm2: 1026 },
  { name: 'Balasing', slug: 'balasing', classification: 'Rural', district: 'North', population2020: 9732, areaKm2: 6.37, densityPerKm2: 1528 },
  { name: 'Buenavista', slug: 'buenavista', classification: 'Rural', district: 'South', population2020: 2821, areaKm2: 2.46, densityPerKm2: 1147 },
  { name: 'Bulac', slug: 'bulac', classification: 'Rural', district: 'East', population2020: 10015, areaKm2: 5.2, densityPerKm2: 1926 },
  { name: 'Camangyanan', slug: 'camangyanan', classification: 'Rural', district: 'South', population2020: 5019, areaKm2: 2.48, densityPerKm2: 2024 },
  { name: 'Catmon', slug: 'catmon', classification: 'Urban', district: 'East', population2020: 15938, areaKm2: 8.29, densityPerKm2: 1923 },
  { name: 'Caypombo', slug: 'caypombo', classification: 'Urban', district: 'North', population2020: 32674, areaKm2: 4.16, densityPerKm2: 7854 },
  { name: 'Caysio', slug: 'caysio', classification: 'Rural', district: 'West', population2020: 14979, areaKm2: 3.12, densityPerKm2: 4801 },
  { name: 'Guyong', slug: 'guyong', classification: 'Urban', district: 'West', population2020: 16909, areaKm2: 3.62, densityPerKm2: 4671 },
  { name: 'Lalakhan', slug: 'lalakhan', classification: 'Rural', district: 'West', population2020: 2319, areaKm2: 0.34, densityPerKm2: 6821 },
  { name: 'Mag-asawang Sapa', slug: 'mag-asawang-sapa', classification: 'Rural', district: 'North', population2020: 10381, areaKm2: 1.13, densityPerKm2: 9187 },
  { name: 'Mahabang Parang', slug: 'mahabang-parang', classification: 'Rural', district: 'South', population2020: 5140, areaKm2: 1.05, densityPerKm2: 4895 },
  { name: 'Manggahan', slug: 'manggahan', classification: 'Rural', district: 'West', population2020: 2779, areaKm2: 1.64, densityPerKm2: 1695 },
  { name: 'Parada', slug: 'parada', classification: 'Urban', district: 'East', population2020: 9419, areaKm2: 4.07, densityPerKm2: 2314 },
  { name: 'Poblacion', slug: 'poblacion', classification: 'Urban', district: 'Downtown', population2020: 12871, areaKm2: 2.8, densityPerKm2: 4597 },
  { name: 'Pulong Buhangin', slug: 'pulong-buhangin', classification: 'Urban', district: 'North', population2020: 41218, areaKm2: 14.38, densityPerKm2: 2866 },
  { name: 'San Gabriel', slug: 'san-gabriel', classification: 'Urban', district: 'South', population2020: 9630, areaKm2: 3.68, densityPerKm2: 2617 },
  { name: 'San Jose Patag', slug: 'san-jose-patag', classification: 'Urban', district: 'West', population2020: 13985, areaKm2: 2.52, densityPerKm2: 5550 },
  { name: 'San Vicente', slug: 'san-vicente', classification: 'Urban', district: 'East', population2020: 24451, areaKm2: 7.25, densityPerKm2: 3373 },
  { name: 'Santa Clara', slug: 'santa-clara', classification: 'Urban', district: 'Downtown', population2020: 12419, areaKm2: 2.15, densityPerKm2: 5776 },
  { name: 'Santa Cruz', slug: 'santa-cruz', classification: 'Urban', district: 'West', population2020: 11364, areaKm2: 2.27, densityPerKm2: 5006 },
  { name: 'Silangan', slug: 'silangan', classification: 'Rural', district: 'North', population2020: 2102, areaKm2: 0.94, densityPerKm2: 2236 },
  { name: 'Tabing Bakod', slug: 'tabing-bakod', classification: 'Rural', district: 'South', population2020: 5410, areaKm2: 1.25, densityPerKm2: 4328 },
  { name: 'Tumana', slug: 'tumana', classification: 'Rural', district: 'South', population2020: 10406, areaKm2: 2.12, densityPerKm2: 4908 },
];

const TOTAL_POPULATION = 289820;

const ALIAS_MAP = new Map([
  ['bagbaguin', 'bagbaguin'],
  ['balasing', 'balasing'],
  ['buenavista', 'buenavista'],
  ['bulac', 'bulac'],
  ['camangyanan', 'camangyanan'],
  ['catmon', 'catmon'],
  ['caypombo', 'caypombo'],
  ['cay pombo', 'caypombo'],
  ['caysio', 'caysio'],
  ['guyong', 'guyong'],
  ['lalakhan', 'lalakhan'],
  ['mag-asawang sapa', 'mag-asawang-sapa'],
  ['mag asawang sapa', 'mag-asawang-sapa'],
  ['mahabang parang', 'mahabang-parang'],
  ['manggahan', 'manggahan'],
  ['parada', 'parada'],
  ['poblacion', 'poblacion'],
  ['población', 'poblacion'],
  ['pulong buhangin', 'pulong-buhangin'],
  ['san gabriel', 'san-gabriel'],
  ['san jose patag', 'san-jose-patag'],
  ['san vicente', 'san-vicente'],
  ['santa clara', 'santa-clara'],
  ['sta. clara', 'santa-clara'],
  ['sta clara', 'santa-clara'],
  ['santa cruz', 'santa-cruz'],
  ['sta. cruz', 'santa-cruz'],
  ['sta cruz', 'santa-cruz'],
  ['silangan', 'silangan'],
  ['tabing bakod', 'tabing-bakod'],
  ['tabing bakod (sto. tomas)', 'tabing-bakod'],
  ['santo tomas', 'tabing-bakod'],
  ['sto. tomas', 'tabing-bakod'],
  ['tumana', 'tumana'],
]);

function normalizeName(raw) {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^brgy\.?\s+|^barangay\s+/i, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function resolveSlug(rawName) {
  const norm = normalizeName(rawName);
  if (ALIAS_MAP.has(norm)) return ALIAS_MAP.get(norm);
  const stripped = norm.replace(/\s*\([^)]*\)\s*/g, '').trim();
  if (ALIAS_MAP.has(stripped)) return ALIAS_MAP.get(stripped);
  return null;
}

function roundCoords(coords) {
  if (typeof coords[0] === 'number') {
    return [Number(coords[0].toFixed(5)), Number(coords[1].toFixed(5))];
  }
  return coords.map(roundCoords);
}

function computeRingCentroidAndArea(ring) {
  let signedArea = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[i + 1];
    const cross = x0 * y1 - x1 * y0;
    signedArea += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  signedArea *= 0.5;
  if (Math.abs(signedArea) < 1e-12) {
    const avg = ring.reduce(
      (acc, pt) => [acc[0] + pt[0], acc[1] + pt[1]],
      [0, 0]
    );
    return { area: 0, centroid: [avg[0] / ring.length, avg[1] / ring.length] };
  }
  return {
    area: Math.abs(signedArea),
    centroid: [cx / (6 * signedArea), cy / (6 * signedArea)],
  };
}

function computeGeometryMetrics(geometry) {
  const rings = [];
  if (geometry.type === 'Polygon') {
    if (geometry.coordinates[0]) rings.push(geometry.coordinates[0]);
  } else if (geometry.type === 'MultiPolygon') {
    for (const poly of geometry.coordinates) {
      if (poly[0]) rings.push(poly[0]);
    }
  }

  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;
  let bestArea = -1;
  let bestCentroid = [0, 0];

  for (const ring of rings) {
    for (const [lng, lat] of ring) {
      if (lng < minLng) minLng = lng;
      if (lat < minLat) minLat = lat;
      if (lng > maxLng) maxLng = lng;
      if (lat > maxLat) maxLat = lat;
    }
    const { area, centroid } = computeRingCentroidAndArea(ring);
    if (area > bestArea) {
      bestArea = area;
      bestCentroid = centroid;
    }
  }

  return {
    centroidLng: Number(bestCentroid[0].toFixed(5)),
    centroidLat: Number(bestCentroid[1].toFixed(5)),
    bbox: [
      Number(minLng.toFixed(5)),
      Number(minLat.toFixed(5)),
      Number(maxLng.toFixed(5)),
      Number(maxLat.toFixed(5)),
    ],
  };
}

function findSantaMariaGeoJson(extractDir) {
  const candidates = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name.endsWith('.json')) {
        if (entry.name.includes('0301423') || entry.name.includes('031423') || entry.name.includes('bgysubmun')) {
          candidates.push(full);
        }
      }
    }
  }
  walk(extractDir);

  for (const file of candidates) {
    if (file.includes('0301423') || file.includes('031423')) {
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (data?.features?.length === 24) {
        return { file, data };
      }
    }
  }

  for (const file of candidates) {
    const raw = fs.readFileSync(file, 'utf8');
    if (raw.includes('Pulong Buhangin') && raw.includes('Caypombo') || (raw.includes('Pulong Buhangin') && raw.includes('Cay Pombo'))) {
      const data = JSON.parse(raw);
      return { file, data };
    }
  }
  throw new Error('Could not locate Santa Maria, Bulacan barangays GeoJSON in archive.');
}

function ringSignedArea(ring) {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[i + 1];
    area += x0 * y1 - x1 * y0;
  }
  return area * 0.5;
}

function ensureWinding(ring, clockwise) {
  const area = ringSignedArea(ring);
  const isClockwise = area < 0;
  return isClockwise === clockwise ? ring : [...ring].reverse();
}

function findMunicipalityOutline(extractDir) {
  const files = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.json') && entry.name.includes('municities')) files.push(full);
    }
  }
  walk(extractDir);

  for (const f of files) {
    const raw = fs.readFileSync(f, 'utf8');
    if (!raw.includes('Santa Maria')) continue;
    const fc = JSON.parse(raw);
    const hit = (fc.features || []).find((feat) => {
      const p = feat.properties || {};
      const psgc = String(p.adm3_psgc || p.ADM3_PCODE || '');
      const name = String(p.adm3_en || p.ADM3_EN || '');
      return psgc.includes('301423') || (name === 'Santa Maria' && String(p.adm2_psgc || '').includes('3014'));
    });
    if (hit) return hit;
  }
  throw new Error('Could not locate Santa Maria, Bulacan municipal boundary in municities GeoJSON.');
}

async function main() {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sm-geojson-'));
  const zipPath = path.join(tmpRoot, 'geojson-medres.zip');
  const extractDir = path.join(tmpRoot, 'extracted');

  try {
    console.log('Downloading philippines-json-maps geojson-medres.zip...');
    execFileSync('curl.exe', ['-fsSL', '-o', zipPath, ZIP_URL], { stdio: 'inherit' });

    console.log('Extracting archive...');
    fs.mkdirSync(extractDir, { recursive: true });
    execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-Command',
        `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory('${zipPath}', '${extractDir}')`,
      ],
      { stdio: 'inherit' }
    );

    const { file, data } = findSantaMariaGeoJson(extractDir);
    console.log(`Found Santa Maria GeoJSON: ${path.basename(file)} (${data.features.length} features)`);

    const byPopDesc = [...BARANGAY_DATASET].sort((a, b) => b.population2020 - a.population2020);
    const rankMap = new Map(byPopDesc.map((b, idx) => [b.slug, idx + 1]));
    const datasetMap = new Map(BARANGAY_DATASET.map((b) => [b.slug, b]));

    const matchedFeatures = [];
    const seenSlugs = new Set();

    for (const feat of data.features) {
      const props = feat.properties || {};
      const rawName = props.adm4_en || props.ADM4_EN || props.name || props.BRGY || '';
      const slug = resolveSlug(rawName);
      if (!slug) {
        throw new Error(`Unrecognized barangay name in GeoJSON: "${rawName}"`);
      }
      if (seenSlugs.has(slug)) {
        throw new Error(`Duplicate barangay slug "${slug}" from "${rawName}"`);
      }
      seenSlugs.add(slug);

      const meta = datasetMap.get(slug);
      const roundedGeometry = {
        type: feat.geometry.type,
        coordinates: roundCoords(feat.geometry.coordinates),
      };
      const metrics = computeGeometryMetrics(roundedGeometry);

      const featureId = BARANGAY_DATASET.findIndex((b) => b.slug === slug) + 1;
      matchedFeatures.push({
        type: 'Feature',
        id: featureId,
        properties: {
          featureId,
          slug: meta.slug,
          name: meta.name,
          psgc: String(props.adm4_psgc || props.ADM4_PCODE || ''),
          classification: meta.classification,
          district: meta.district,
          population2020: meta.population2020,
          populationShare: Number(((meta.population2020 / TOTAL_POPULATION) * 100).toFixed(2)),
          populationRank: rankMap.get(slug),
          areaKm2: meta.areaKm2,
          densityPerKm2: meta.densityPerKm2,
          centroidLng: metrics.centroidLng,
          centroidLat: metrics.centroidLat,
          bbox: metrics.bbox,
          zipCode: '3022',
        },
        geometry: roundedGeometry,
      });
    }

    if (matchedFeatures.length !== 24) {
      throw new Error(`Expected 24 barangays, got ${matchedFeatures.length}`);
    }

    matchedFeatures.sort((a, b) => a.id - b.id);

    const munBbox = matchedFeatures.reduce(
      (acc, f) => {
        const b = f.properties.bbox;
        return [
          Math.min(acc[0], b[0]),
          Math.min(acc[1], b[1]),
          Math.max(acc[2], b[2]),
          Math.max(acc[3], b[3]),
        ];
      },
      [Infinity, Infinity, -Infinity, -Infinity]
    );

    const popSum = matchedFeatures.reduce((s, f) => s + f.properties.population2020, 0);
    if (popSum !== TOTAL_POPULATION) {
      throw new Error(`Population sum mismatch: expected ${TOTAL_POPULATION}, got ${popSum}`);
    }

    for (const f of matchedFeatures) {
      const { centroidLat, centroidLng, name } = f.properties;
      if (centroidLat < 14.77 || centroidLat > 14.91 || centroidLng < 120.92 || centroidLng > 121.05) {
        throw new Error(`Centroid out of Santa Maria bounds for ${name}: [${centroidLng}, ${centroidLat}]`);
      }
    }

    const output = {
      type: 'FeatureCollection',
      metadata: {
        municipality: 'Santa Maria',
        province: 'Bulacan',
        region: 'Region III - Central Luzon',
        psgc: '0301423000',
        totalPopulation2020: TOTAL_POPULATION,
        landAreaKm2: 90.92,
        barangayCount: 24,
        bbox: munBbox,
        source: 'faeldon/philippines-json-maps v1.1.1 (PSA/NAMRIA) + PSA 2020 Census',
      },
      features: matchedFeatures,
    };

    const jsonText = JSON.stringify(output);
    const outPublic = path.resolve('public/data/santa-maria-barangays.geojson');
    const outData = path.resolve('data/santa-maria-barangays.geojson');
    fs.writeFileSync(outPublic, jsonText, 'utf8');
    fs.writeFileSync(outData, jsonText, 'utf8');

    // Build inverted spotlight mask + crisp municipal outer outline
    const munFeat = findMunicipalityOutline(extractDir);
    const roundedMunGeom = {
      type: munFeat.geometry.type,
      coordinates: roundCoords(munFeat.geometry.coordinates),
    };
    const outerRings =
      roundedMunGeom.type === 'Polygon'
        ? [roundedMunGeom.coordinates[0]]
        : roundedMunGeom.coordinates.map((poly) => poly[0]);

    const worldRing = ensureWinding(
      [
        [-180, -85],
        [180, -85],
        [180, 85],
        [-180, 85],
        [-180, -85],
      ],
      false
    );
    const holeRings = outerRings.map((r) => ensureWinding(r, true));

    const maskCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { kind: 'outside-mask' },
          geometry: {
            type: 'Polygon',
            coordinates: [worldRing, ...holeRings],
          },
        },
        {
          type: 'Feature',
          properties: { kind: 'municipality-outline', name: 'Santa Maria, Bulacan' },
          geometry: roundedMunGeom,
        },
      ],
    };

    const maskText = JSON.stringify(maskCollection);
    const maskPublic = path.resolve('public/data/santa-maria-mask.geojson');
    const maskData = path.resolve('data/santa-maria-mask.geojson');
    fs.writeFileSync(maskPublic, maskText, 'utf8');
    fs.writeFileSync(maskData, maskText, 'utf8');
    console.log(`SUCCESS: Wrote ${maskPublic} (${(Buffer.byteLength(maskText, 'utf8') / 1024).toFixed(1)} KB)`);

    const sizeKb = (Buffer.byteLength(jsonText, 'utf8') / 1024).toFixed(1);
    console.log(`SUCCESS: Wrote ${outPublic} (${sizeKb} KB, 24 features, pop=${popSum}, bbox=${JSON.stringify(munBbox)})`);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
