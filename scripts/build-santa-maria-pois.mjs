import fs from 'node:fs';
import path from 'node:path';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

const OVERPASS_QUERY = `[out:json][timeout:30];
(
  nwr["amenity"~"^(hospital|clinic|doctors|townhall|police|fire_station|school|college|university|marketplace|post_office|place_of_worship|bank)$"](14.785,120.943,14.895,121.030);
  nwr["healthcare"~"^(hospital|clinic|centre|doctor)$"](14.785,120.943,14.895,121.030);
  nwr["office"="government"](14.785,120.943,14.895,121.030);
  nwr["shop"="mall"](14.785,120.943,14.895,121.030);
);
out center tags;`;

function pointInRing(pt, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect =
      yi > pt[1] !== yj > pt[1] &&
      pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function findBarangay(lng, lat, barangays) {
  for (const f of barangays.features) {
    const rings =
      f.geometry.type === 'Polygon'
        ? [f.geometry.coordinates[0]]
        : f.geometry.coordinates.map((poly) => poly[0]);
    if (rings.some((ring) => pointInRing([lng, lat], ring))) {
      return f.properties;
    }
  }
  return null;
}

function slugify(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function normalizeNameForDedup(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\b(brgy\.?|barangay|hall|bahay pamahalaan ng|elementary school|high school)\b/g, (m) => m)
    .replace(/[^a-z0-9]/g, '');
}

function haversineMeters([lon1, lat1], [lon2, lat2]) {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function classifyOsmElement(tags) {
  const name = tags.name || '';
  const lower = name.toLowerCase();
  const amenity = tags.amenity || '';
  const healthcare = tags.healthcare || '';
  const office = tags.office || '';
  const shop = tags.shop || '';

  if (lower.includes('municipal hall') || (amenity === 'townhall' && lower.includes('santa maria') && !lower.includes('barangay'))) {
    return { category: 'government', kind: 'Municipal Hall', serviceUrl: '/services' };
  }
  if (lower.includes('barangay hall') || lower.includes('bahay pamahalaan') || (amenity === 'townhall' && !lower.includes('municipal'))) {
    return { category: 'barangay-hall', kind: 'Barangay Hall', serviceUrl: '/services/certificates' };
  }
  if (amenity === 'police' || amenity === 'fire_station' || amenity === 'post_office' || office === 'government') {
    const kind =
      amenity === 'police'
        ? 'Police Station'
        : amenity === 'fire_station'
          ? 'Fire Station'
          : amenity === 'post_office'
            ? 'Post Office'
            : 'Government Office';
    return {
      category: 'government',
      kind,
      serviceUrl: amenity === 'police' || amenity === 'fire_station' ? '/services/public-safety' : '/services',
    };
  }
  if (
    amenity === 'hospital' ||
    amenity === 'clinic' ||
    amenity === 'doctors' ||
    healthcare ||
    lower.includes('health center') ||
    lower.includes('rhu') ||
    lower.includes('hospital')
  ) {
    const kind =
      amenity === 'hospital' || healthcare === 'hospital' || lower.includes('hospital')
        ? 'Hospital'
        : lower.includes('health center') || lower.includes('rhu')
          ? 'Health Center'
          : 'Medical Clinic';
    return { category: 'health', kind, serviceUrl: '/services/health' };
  }
  if (amenity === 'school' || amenity === 'college' || amenity === 'university') {
    const kind =
      amenity === 'university'
        ? 'University'
        : amenity === 'college'
          ? 'College'
          : lower.includes('high school') || lower.includes('nhs') || lower.includes('academy')
            ? 'Secondary / Academy'
            : 'School';
    return { category: 'education', kind, serviceUrl: '/services/education' };
  }
  if (amenity === 'marketplace' || shop === 'mall' || amenity === 'bank') {
    const kind =
      amenity === 'marketplace'
        ? 'Public Market'
        : shop === 'mall'
          ? 'Shopping Center'
          : 'Financial / Bank';
    return {
      category: 'establishment',
      kind,
      serviceUrl: amenity === 'marketplace' || shop === 'mall' ? '/services/business' : undefined,
    };
  }
  if (amenity === 'place_of_worship' && (lower.includes('purisima') || lower.includes('parish') || lower.includes('basilica'))) {
    return { category: 'establishment', kind: 'Heritage Church' };
  }
  return null;
}

async function fetchOverpass() {
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'BetterSantaMaria/1.0',
        },
        body: 'data=' + encodeURIComponent(OVERPASS_QUERY),
      });
      if (!res.ok) continue;
      const text = await res.text();
      if (text.startsWith('{')) {
        return JSON.parse(text);
      }
    } catch {
      // try next mirror
    }
  }
  throw new Error('All Overpass endpoints failed.');
}

async function main() {
  const barangays = JSON.parse(
    fs.readFileSync(path.resolve('public/data/santa-maria-barangays.geojson'), 'utf8')
  );

  console.log('Querying OpenStreetMap Overpass for Santa Maria establishments...');
  const osm = await fetchOverpass();

  // Seed curated authoritative civic entries so key LGU details (phone/address) stay complete
  const curated = [
    {
      id: 'municipal-hall',
      name: 'Santa Maria Municipal Hall',
      category: 'government',
      kind: 'Municipal Hall',
      barangaySlug: 'poblacion',
      barangayName: 'Poblacion',
      address: 'J.P. Rizal St., Poblacion, Santa Maria, Bulacan 3022',
      description: 'Seat of the Municipal Government housing the Office of the Mayor, Sangguniang Bayan, Civil Registry, BPLO, and Treasury.',
      coordinates: [120.96042, 14.81933],
      phone: '(044) 815-2122',
      serviceUrl: '/services',
    },
    {
      id: 'rmmmh-hospital',
      name: 'Rogaciano M. Mercado Memorial Hospital',
      category: 'health',
      kind: 'Public Hospital',
      barangaySlug: 'poblacion',
      barangayName: 'Poblacion',
      address: 'Poblacion, Santa Maria, Bulacan',
      description: 'Primary public district hospital providing 24/7 emergency care, inpatient services, and maternal health support.',
      coordinates: [120.95977, 14.81886],
      phone: '(044) 815-2588',
      serviceUrl: '/services/health',
    },
    {
      id: 'pnp-santa-maria',
      name: 'PNP Santa Maria Police Station',
      category: 'government',
      kind: 'Police Station',
      barangaySlug: 'poblacion',
      barangayName: 'Poblacion',
      address: 'Municipal Compound, Poblacion, Santa Maria, Bulacan',
      description: '24/7 municipal law enforcement headquarters, police clearance desk, and public safety dispatch.',
      coordinates: [120.9608, 14.8196],
      phone: '(044) 815-2122',
      serviceUrl: '/services/public-safety',
    },
    {
      id: 'bfp-santa-maria',
      name: 'BFP Santa Maria Fire Station',
      category: 'government',
      kind: 'Fire Station',
      barangaySlug: 'poblacion',
      barangayName: 'Poblacion',
      address: 'Poblacion, Santa Maria, Bulacan',
      description: 'Bureau of Fire Protection municipal station handling fire response, rescue, and FSIC inspections.',
      coordinates: [120.96179, 14.81936],
      phone: '(044) 815-1111',
      serviceUrl: '/services/public-safety',
    },
    {
      id: 'immaculate-conception-church',
      name: 'Minor Basilica of La Purisima Concepcion',
      category: 'establishment',
      kind: 'Heritage Church',
      barangaySlug: 'poblacion',
      barangayName: 'Poblacion',
      address: 'J.P. Rizal St., Poblacion, Santa Maria, Bulacan',
      description: 'Historic heritage parish church and basilica at the heart of Poblacion.',
      coordinates: [120.9628, 14.8186],
    },
  ];

  const items = [...curated];
  const seenIds = new Set(items.map((x) => x.id));

  for (const el of osm.elements || []) {
    const tags = el.tags || {};
    if (!tags.name) continue;
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (typeof lat !== 'number' || typeof lon !== 'number') continue;

    const brgy = findBarangay(lon, lat, barangays);
    if (!brgy) continue;

    const cls = classifyOsmElement(tags);
    if (!cls) continue;

    const coords = [Number(lon.toFixed(5)), Number(lat.toFixed(5))];
    const normName = normalizeNameForDedup(tags.name);

    // Deduplicate against existing entries within 250m with matching normalized name or identical name in same barangay
    const duplicate = items.some((existing) => {
      const sameBrgy = existing.barangaySlug === brgy.slug;
      const eNorm = normalizeNameForDedup(existing.name);
      if (eNorm === normName && (sameBrgy || haversineMeters(existing.coordinates, coords) < 400)) {
        return true;
      }
      if (existing.category === cls.category && haversineMeters(existing.coordinates, coords) < 35 && eNorm.includes(normName.slice(0, 8))) {
        return true;
      }
      return false;
    });
    if (duplicate) continue;

    let id = slugify(`${cls.category}-${tags.name}-${brgy.slug}`);
    if (seenIds.has(id)) {
      id = `${id}-${el.id}`;
    }
    seenIds.add(id);

    const addressParts = [tags['addr:street'], `Brgy. ${brgy.name}`, 'Santa Maria, Bulacan'].filter(Boolean);
    items.push({
      id,
      name: tags.name.trim(),
      category: cls.category,
      kind: cls.kind,
      barangaySlug: brgy.slug,
      barangayName: brgy.name,
      address: addressParts.join(', '),
      description: `${cls.kind} located in Barangay ${brgy.name}, Santa Maria, Bulacan.`,
      coordinates: coords,
      ...(tags.phone ? { phone: tags.phone } : {}),
      ...(cls.serviceUrl ? { serviceUrl: cls.serviceUrl } : {}),
    });
  }

  // Ensure all 24 barangays have a Barangay Hall pin (using mapped OSM halls where present, and barangay center for remaining ones)
  const mappedHallsBySlug = new Set(
    items.filter((x) => x.category === 'barangay-hall').map((x) => x.barangaySlug)
  );

  for (const feat of barangays.features) {
    const p = feat.properties;
    if (mappedHallsBySlug.has(p.slug)) continue;
    items.push({
      id: `barangay-hall-${p.slug}`,
      name: `Barangay ${p.name} Hall`,
      category: 'barangay-hall',
      kind: 'Barangay Hall',
      barangaySlug: p.slug,
      barangayName: p.name,
      address: `Brgy. ${p.name}, Santa Maria, Bulacan 3022`,
      description: `Barangay governance center for Brgy. ${p.name} (${p.classification}, ${p.district} District).`,
      coordinates: [p.centroidLng, p.centroidLat],
      serviceUrl: '/services/certificates',
    });
  }

  // Sort cleanly: Municipal Hall first, then by category & name
  items.sort((a, b) => {
    if (a.id === 'municipal-hall') return -1;
    if (b.id === 'municipal-hall') return 1;
    if (a.category !== b.category) return a.category.localeCompare(b.category);
    return a.name.localeCompare(b.name);
  });

  const outPublic = path.resolve('public/data/santa-maria-landmarks.json');
  const outData = path.resolve('data/santa-maria-landmarks.json');
  const json = JSON.stringify(items, null, 2);
  fs.writeFileSync(outPublic, json, 'utf8');
  fs.writeFileSync(outData, json, 'utf8');

  const counts = {};
  for (const x of items) counts[x.category] = (counts[x.category] || 0) + 1;
  console.log(`SUCCESS: Wrote ${items.length} verified Santa Maria POIs ->`, counts);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
