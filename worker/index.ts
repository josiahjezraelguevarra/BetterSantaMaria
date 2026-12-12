import {
  SANTA_MARIA_BARANGAYS,
  SURVEY_FREQUENCIES,
  SURVEY_FRUSTRATIONS,
  SURVEY_PRIORITIES,
  SURVEY_SECTORS,
  type ApprovedSurveyComment,
  type SurveyCommentStatus,
  type SurveyFrequencyId,
  type SurveyFrustrationId,
  type SurveyLanguage,
  type SurveyPriorityId,
  type SurveyRatingValue,
  type SurveySectorId,
  type SurveySummaryResponse,
} from '../src/types/survey';

interface ParsedSubmission {
  barangaySlug: string | null;
  serviceFrequency: SurveyFrequencyId;
  overallRating: SurveyRatingValue;
  sectorRatings: Record<SurveySectorId, SurveyRatingValue>;
  priorities: SurveyPriorityId[];
  topFrustration: SurveyFrustrationId;
  comment: string | null;
  language: SurveyLanguage;
  turnstileToken: string;
}

const VALID_FREQUENCIES = new Set<string>(SURVEY_FREQUENCIES.map((f) => f.id));
const VALID_SECTORS = SURVEY_SECTORS.map((s) => s.id);
const VALID_PRIORITIES = new Set<string>(SURVEY_PRIORITIES.map((p) => p.id));
const VALID_FRUSTRATIONS = new Set<string>(SURVEY_FRUSTRATIONS.map((f) => f.id));
const BARANGAY_NAME_MAP = new Map<string, string>(
  SANTA_MARIA_BARANGAYS.map((b) => [b.slug, b.name])
);

const MAX_BODY_BYTES = 8192;
const K_ANONYMITY_THRESHOLD = 3;

function jsonResponse(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function isValidRating(val: unknown): val is SurveyRatingValue {
  return typeof val === 'number' && Number.isInteger(val) && val >= 1 && val <= 5;
}

function getManilaDayKey(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function verifyBearerToken(authHeader: string | null, expectedSecret: string | undefined): Promise<'ok' | 'unconfigured' | 'unauthorized'> {
  if (!expectedSecret || expectedSecret.trim().length < 16) {
    return 'unconfigured';
  }
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return 'unauthorized';
  }
  const provided = authHeader.slice(7).trim();
  if (!provided) return 'unauthorized';

  const encoder = new TextEncoder();
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expectedSecret.trim())),
  ]);
  return crypto.subtle.timingSafeEqual(providedHash, expectedHash) ? 'ok' : 'unauthorized';
}

async function verifyTurnstile(token: string, clientIp: string, env: Env): Promise<boolean> {
  const secret = env.TURNSTILE_SECRET;
  const allowDev = env.ALLOW_DEV_TURNSTILE === 'true';
  if (!secret || typeof token !== 'string' || token.length === 0 || token.length > 2048) {
    return false;
  }

  const expectedAction = env.TURNSTILE_ACTION || 'civic_survey';
  const expectedHostnames = new Set(
    (env.TURNSTILE_HOSTNAMES ?? '')
      .split(',')
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean)
  );
  if (!allowDev && expectedHostnames.size === 0) {
    return false;
  }

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        secret,
        response: token,
        remoteip: clientIp,
      }),
    });
    if (!res.ok) return false;
    const result = (await res.json()) as {
      success?: boolean;
      action?: string;
      hostname?: string;
    };
    if (result.success !== true) return false;
    if (allowDev) return true;

    const host = (result.hostname || '').toLowerCase();
    return result.action === expectedAction && expectedHostnames.has(host);
  } catch {
    return false;
  }
}

function validateSubmissionPayload(raw: unknown): { ok: true; data: ParsedSubmission } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Invalid request payload.' };
  }
  const obj = raw as Record<string, unknown>;

  let barangaySlug: string | null = null;
  if (obj.barangaySlug !== null && obj.barangaySlug !== undefined && obj.barangaySlug !== '') {
    if (typeof obj.barangaySlug !== 'string' || !BARANGAY_NAME_MAP.has(obj.barangaySlug)) {
      return { ok: false, error: 'Invalid barangay selection.' };
    }
    barangaySlug = obj.barangaySlug;
  }

  if (typeof obj.serviceFrequency !== 'string' || !VALID_FREQUENCIES.has(obj.serviceFrequency)) {
    return { ok: false, error: 'Please select how often you use municipal services.' };
  }

  if (!isValidRating(obj.overallRating)) {
    return { ok: false, error: 'Please select an overall satisfaction rating from 1 to 5.' };
  }

  if (!obj.sectorRatings || typeof obj.sectorRatings !== 'object' || Array.isArray(obj.sectorRatings)) {
    return { ok: false, error: 'Please rate all 6 municipal service sectors.' };
  }
  const rawSectors = obj.sectorRatings as Record<string, unknown>;
  const sectorRatings = {} as Record<SurveySectorId, SurveyRatingValue>;
  for (const sector of VALID_SECTORS) {
    const val = rawSectors[sector];
    if (!isValidRating(val)) {
      return { ok: false, error: `Missing or invalid rating for sector: ${sector}.` };
    }
    sectorRatings[sector] = val;
  }

  if (!Array.isArray(obj.priorities) || obj.priorities.length < 1 || obj.priorities.length > 3) {
    return { ok: false, error: 'Please choose 1 to 3 priority focus areas.' };
  }
  const uniquePriorities: SurveyPriorityId[] = [];
  for (const item of obj.priorities) {
    if (typeof item !== 'string' || !VALID_PRIORITIES.has(item)) {
      return { ok: false, error: 'Invalid priority selection.' };
    }
    const typed = item as SurveyPriorityId;
    if (!uniquePriorities.includes(typed)) {
      uniquePriorities.push(typed);
    }
  }
  if (uniquePriorities.length < 1 || uniquePriorities.length > 3) {
    return { ok: false, error: 'Please choose between 1 and 3 unique priorities.' };
  }

  if (typeof obj.topFrustration !== 'string' || !VALID_FRUSTRATIONS.has(obj.topFrustration)) {
    return { ok: false, error: 'Please select your main city frustration.' };
  }

  let comment: string | null = null;
  if (obj.comment !== undefined && obj.comment !== null) {
    if (typeof obj.comment !== 'string') {
      return { ok: false, error: 'Comment must be text.' };
    }
    const cleaned = obj.comment.replace(/\r\n/g, '\n').trim();
    if (cleaned.length > 500) {
      return { ok: false, error: 'Comments must be 500 characters or fewer.' };
    }
    if (cleaned.length > 0) {
      comment = cleaned;
    }
  }

  const language: SurveyLanguage = obj.language === 'fil' ? 'fil' : 'en';

  if (typeof obj.turnstileToken !== 'string' || obj.turnstileToken.trim().length === 0 || obj.turnstileToken.length > 2048) {
    return { ok: false, error: 'Please complete the human verification check.' };
  }

  return {
    ok: true,
    data: {
      barangaySlug,
      serviceFrequency: obj.serviceFrequency as SurveyFrequencyId,
      overallRating: obj.overallRating,
      sectorRatings,
      priorities: uniquePriorities,
      topFrustration: obj.topFrustration as SurveyFrustrationId,
      comment,
      language,
      turnstileToken: obj.turnstileToken.trim(),
    },
  };
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

async function handleSubmitSurvey(request: Request, env: Env): Promise<Response> {
  const contentLength = Number(request.headers.get('content-length') || '0');
  if (contentLength > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: 'Payload too large.' }, 413);
  }

  const rawText = await request.text();
  const byteSize = new TextEncoder().encode(rawText).byteLength;
  if (byteSize > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: 'Payload too large.' }, 413);
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return jsonResponse({ ok: false, error: 'Malformed JSON body.' }, 400);
  }

  const validation = validateSubmissionPayload(parsedJson);
  if (!validation.ok) {
    return jsonResponse({ ok: false, error: validation.error }, 400);
  }

  const data = validation.data;
  const clientIp = request.headers.get('CF-Connecting-IP') || '127.0.0.1';
  const turnstileOk = await verifyTurnstile(data.turnstileToken, clientIp, env);
  if (!turnstileOk) {
    return jsonResponse(
      { ok: false, code: 'TURNSTILE_FAILED', error: 'Human verification failed. Please retry the check.' },
      403
    );
  }

  const dayKey = getManilaDayKey();
  const salt = env.RATE_LIMIT_SALT || 'default-local-salt';
  const userAgent = (request.headers.get('User-Agent') || '').slice(0, 80);
  const fingerprintHash = await sha256Hex(`${salt}:${dayKey}:${clientIp}:${userAgent}`);

  const existing = await env.DB.prepare(
    'SELECT 1 AS found FROM survey_rate_limits WHERE day_key = ? AND fingerprint_hash = ? LIMIT 1'
  )
    .bind(dayKey, fingerprintHash)
    .first<{ found: number }>();

  if (existing) {
    return jsonResponse(
      {
        ok: false,
        code: 'ALREADY_SUBMITTED_TODAY',
        error: 'An anonymous response was already submitted from this network today. Thank you for participating!',
      },
      429
    );
  }

  const responseId = crypto.randomUUID();
  const commentStatus: SurveyCommentStatus = data.comment ? 'pending' : 'none';

  try {
    await env.DB.batch([
      env.DB.prepare('INSERT INTO survey_rate_limits (day_key, fingerprint_hash) VALUES (?, ?)').bind(
        dayKey,
        fingerprintHash
      ),
      env.DB.prepare(
        `INSERT INTO survey_responses (
          id,
          barangay_slug,
          service_frequency,
          overall_rating,
          sector_health,
          sector_permits,
          sector_infrastructure,
          sector_sanitation,
          sector_safety,
          sector_transparency,
          priorities_json,
          top_frustration,
          comment,
          comment_status,
          language
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        responseId,
        data.barangaySlug,
        data.serviceFrequency,
        data.overallRating,
        data.sectorRatings.health,
        data.sectorRatings.permits,
        data.sectorRatings.infrastructure,
        data.sectorRatings.sanitation,
        data.sectorRatings.safety,
        data.sectorRatings.transparency,
        JSON.stringify(data.priorities),
        data.topFrustration,
        data.comment,
        commentStatus,
        data.language
      ),
    ]);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('UNIQUE constraint failed')) {
      return jsonResponse(
        {
          ok: false,
          code: 'ALREADY_SUBMITTED_TODAY',
          error: 'An anonymous response was already submitted from this network today.',
        },
        429
      );
    }
    throw err;
  }

  return jsonResponse({ ok: true, id: responseId }, 201);
}

async function handleGetSummary(env: Env): Promise<Response> {
  const [aggRow, ratingRows, freqRows, frustrationRows, barangayRows, priorityRows, commentRows] =
    await Promise.all([
      env.DB.prepare(
        `SELECT
          COUNT(*) AS total,
          MAX(created_at) AS last_updated,
          AVG(overall_rating) AS avg_overall,
          AVG(sector_health) AS avg_health,
          AVG(sector_permits) AS avg_permits,
          AVG(sector_infrastructure) AS avg_infrastructure,
          AVG(sector_sanitation) AS avg_sanitation,
          AVG(sector_safety) AS avg_safety,
          AVG(sector_transparency) AS avg_transparency
        FROM survey_responses`
      ).first<{
        total: number;
        last_updated: string | null;
        avg_overall: number | null;
        avg_health: number | null;
        avg_permits: number | null;
        avg_infrastructure: number | null;
        avg_sanitation: number | null;
        avg_safety: number | null;
        avg_transparency: number | null;
      }>(),
      env.DB.prepare('SELECT overall_rating AS rating, COUNT(*) AS cnt FROM survey_responses GROUP BY overall_rating').all<{
        rating: number;
        cnt: number;
      }>(),
      env.DB.prepare('SELECT service_frequency AS id, COUNT(*) AS cnt FROM survey_responses GROUP BY service_frequency').all<{
        id: string;
        cnt: number;
      }>(),
      env.DB.prepare('SELECT top_frustration AS id, COUNT(*) AS cnt FROM survey_responses GROUP BY top_frustration').all<{
        id: string;
        cnt: number;
      }>(),
      env.DB.prepare(
        'SELECT barangay_slug AS slug, COUNT(*) AS cnt, AVG(overall_rating) AS avg_overall FROM survey_responses GROUP BY barangay_slug'
      ).all<{
        slug: string | null;
        cnt: number;
        avg_overall: number;
      }>(),
      env.DB.prepare('SELECT priorities_json FROM survey_responses').all<{ priorities_json: string }>(),
      env.DB.prepare(
        `SELECT id, created_at, barangay_slug, overall_rating, top_frustration, comment
         FROM survey_responses
         WHERE comment_status = 'approved' AND comment IS NOT NULL
         ORDER BY created_at DESC
         LIMIT 20`
      ).all<{
        id: string;
        created_at: string;
        barangay_slug: string | null;
        overall_rating: number;
        top_frustration: string;
        comment: string;
      }>(),
    ]);

  const totalResponses = Number(aggRow?.total || 0);
  const round2 = (n: number | null | undefined) => (n ? Math.round(Number(n) * 100) / 100 : 0);

  const ratingCountMap = new Map<number, number>();
  for (const r of ratingRows.results ?? []) {
    ratingCountMap.set(Number(r.rating), Number(r.cnt));
  }

  const sectorAvgLookup: Record<SurveySectorId, number> = {
    health: round2(aggRow?.avg_health),
    permits: round2(aggRow?.avg_permits),
    infrastructure: round2(aggRow?.avg_infrastructure),
    sanitation: round2(aggRow?.avg_sanitation),
    safety: round2(aggRow?.avg_safety),
    transparency: round2(aggRow?.avg_transparency),
  };

  const priorityCounts = new Map<SurveyPriorityId, number>();
  for (const row of priorityRows.results ?? []) {
    try {
      const list = JSON.parse(row.priorities_json) as unknown;
      if (Array.isArray(list)) {
        for (const p of list) {
          if (typeof p === 'string' && VALID_PRIORITIES.has(p)) {
            const key = p as SurveyPriorityId;
            priorityCounts.set(key, (priorityCounts.get(key) || 0) + 1);
          }
        }
      }
    } catch {
      // Ignore malformed historical JSON row
    }
  }

  const priorityBreakdown = SURVEY_PRIORITIES.map((p) => {
    const count = priorityCounts.get(p.id) || 0;
    return {
      id: p.id,
      count,
      sharePct: totalResponses > 0 ? Math.round((count / totalResponses) * 100) : 0,
    };
  }).sort((a, b) => b.count - a.count);

  const frustrationMap = new Map<string, number>();
  for (const f of frustrationRows.results ?? []) {
    frustrationMap.set(f.id, Number(f.cnt));
  }
  const frustrationBreakdown = SURVEY_FRUSTRATIONS.map((f) => {
    const count = frustrationMap.get(f.id) || 0;
    return {
      id: f.id,
      count,
      sharePct: totalResponses > 0 ? Math.round((count / totalResponses) * 100) : 0,
    };
  }).sort((a, b) => b.count - a.count);

  const freqMap = new Map<string, number>();
  for (const fr of freqRows.results ?? []) {
    freqMap.set(fr.id, Number(fr.cnt));
  }
  const frequencyBreakdown = SURVEY_FREQUENCIES.map((fr) => {
    const count = freqMap.get(fr.id) || 0;
    return {
      id: fr.id,
      count,
      sharePct: totalResponses > 0 ? Math.round((count / totalResponses) * 100) : 0,
    };
  });

  // Enforce k-anonymity threshold (>= 3) on barangay breakdown
  const barangayBreakdown: { slug: string; name: string; count: number; avgOverall: number }[] = [];
  let otherCount = 0;
  let otherWeightedSum = 0;

  for (const b of barangayRows.results ?? []) {
    const cnt = Number(b.cnt);
    const avg = Number(b.avg_overall || 0);
    if (b.slug && BARANGAY_NAME_MAP.has(b.slug) && cnt >= K_ANONYMITY_THRESHOLD) {
      barangayBreakdown.push({
        slug: b.slug,
        name: BARANGAY_NAME_MAP.get(b.slug) || b.slug,
        count: cnt,
        avgOverall: round2(avg),
      });
    } else {
      otherCount += cnt;
      otherWeightedSum += avg * cnt;
    }
  }
  barangayBreakdown.sort((a, b) => b.count - a.count);
  if (otherCount > 0) {
    barangayBreakdown.push({
      slug: 'other',
      name: 'Other / Unspecified (<3 responses grouped)',
      count: otherCount,
      avgOverall: round2(otherWeightedSum / otherCount),
    });
  }

  const approvedComments: ApprovedSurveyComment[] = (commentRows.results ?? []).map((c) => ({
    id: c.id,
    createdAt: c.created_at,
    barangayName: c.barangay_slug ? BARANGAY_NAME_MAP.get(c.barangay_slug) || null : null,
    overallRating: Number(c.overall_rating),
    topFrustration: VALID_FRUSTRATIONS.has(c.top_frustration)
      ? (c.top_frustration as SurveyFrustrationId)
      : 'none_satisfied',
    comment: c.comment,
  }));

  const payload: SurveySummaryResponse = {
    totalResponses,
    overallAverage: round2(aggRow?.avg_overall),
    lastUpdated: aggRow?.last_updated ?? null,
    ratingDistribution: ([1, 2, 3, 4, 5] as SurveyRatingValue[]).map((r) => ({
      rating: r,
      count: ratingCountMap.get(r) || 0,
    })),
    sectorAverages: SURVEY_SECTORS.map((s) => ({
      id: s.id,
      average: sectorAvgLookup[s.id],
      count: totalResponses,
    })),
    priorityBreakdown,
    frustrationBreakdown,
    frequencyBreakdown,
    barangayBreakdown,
    approvedComments,
  };

  return jsonResponse(payload, 200, { 'Cache-Control': 'public, max-age=15' });
}

async function handleAdminListOrExport(request: Request, env: Env, url: URL): Promise<Response> {
  const authResult = await verifyBearerToken(request.headers.get('Authorization'), env.ADMIN_API_TOKEN);
  if (authResult === 'unconfigured') {
    return jsonResponse({ ok: false, error: 'Admin token is not configured on this server.' }, 503);
  }
  if (authResult === 'unauthorized') {
    return jsonResponse({ ok: false, error: 'Unauthorized.' }, 401);
  }

  const statusParam = url.searchParams.get('status') || 'all';
  const formatParam = url.searchParams.get('format') || 'json';
  const rawLimit = Number(url.searchParams.get('limit') || '200');
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(1, Math.floor(rawLimit)), 500) : 200;

  const allowedStatus = new Set(['pending', 'approved', 'rejected', 'none', 'all']);
  const filterStatus = allowedStatus.has(statusParam) ? statusParam : 'all';

  const query =
    filterStatus === 'all'
      ? `SELECT * FROM survey_responses ORDER BY created_at DESC LIMIT ?`
      : `SELECT * FROM survey_responses WHERE comment_status = ? ORDER BY created_at DESC LIMIT ?`;

  const stmt =
    filterStatus === 'all'
      ? env.DB.prepare(query).bind(limit)
      : env.DB.prepare(query).bind(filterStatus, limit);

  const rows = await stmt.all<Record<string, unknown>>();
  const results = rows.results ?? [];

  if (formatParam === 'csv') {
    const columns = [
      'id',
      'created_at',
      'barangay_slug',
      'service_frequency',
      'overall_rating',
      'sector_health',
      'sector_permits',
      'sector_infrastructure',
      'sector_sanitation',
      'sector_safety',
      'sector_transparency',
      'priorities_json',
      'top_frustration',
      'comment_status',
      'comment',
      'language',
    ];
    const headerLine = columns.join(',');
    const lines = results.map((row) => columns.map((col) => escapeCsvCell(row[col])).join(','));
    const csvContent = `${headerLine}\n${lines.join('\n')}\n`;

    return new Response(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="santa-maria-survey-export.csv"',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  return jsonResponse({ ok: true, count: results.length, responses: results });
}

async function handleAdminModerate(request: Request, env: Env, id: string): Promise<Response> {
  const authResult = await verifyBearerToken(request.headers.get('Authorization'), env.ADMIN_API_TOKEN);
  if (authResult === 'unconfigured') {
    return jsonResponse({ ok: false, error: 'Admin token is not configured on this server.' }, 503);
  }
  if (authResult === 'unauthorized') {
    return jsonResponse({ ok: false, error: 'Unauthorized.' }, 401);
  }

  if (!id || id.length > 64) {
    return jsonResponse({ ok: false, error: 'Invalid response id.' }, 400);
  }

  let body: { commentStatus?: unknown };
  try {
    body = (await request.json()) as { commentStatus?: unknown };
  } catch {
    return jsonResponse({ ok: false, error: 'Malformed JSON body.' }, 400);
  }

  if (
    body.commentStatus !== 'approved' &&
    body.commentStatus !== 'rejected' &&
    body.commentStatus !== 'pending'
  ) {
    return jsonResponse({ ok: false, error: 'Invalid commentStatus value.' }, 400);
  }

  const updateRes = await env.DB.prepare(
    'UPDATE survey_responses SET comment_status = ? WHERE id = ?'
  )
    .bind(body.commentStatus, id)
    .run();

  if (!updateRes.meta.changes || updateRes.meta.changes < 1) {
    return jsonResponse({ ok: false, error: 'Survey response not found.' }, 404);
  }

  return jsonResponse({ ok: true, id, commentStatus: body.commentStatus });
}

const workerHandler: ExportedHandler<Env> = {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    try {
      if (pathname === '/api/survey' && request.method === 'POST') {
        return await handleSubmitSurvey(request, env);
      }

      if (pathname === '/api/survey/summary' && request.method === 'GET') {
        return await handleGetSummary(env);
      }

      if (pathname === '/api/admin/survey' && request.method === 'GET') {
        return await handleAdminListOrExport(request, env, url);
      }

      if (pathname.startsWith('/api/admin/survey/') && request.method === 'PATCH') {
        const id = decodeURIComponent(pathname.slice('/api/admin/survey/'.length));
        return await handleAdminModerate(request, env, id);
      }

      if (pathname.startsWith('/api/')) {
        return jsonResponse({ ok: false, error: 'API route not found.' }, 404);
      }

      return await env.ASSETS.fetch(request);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error(
        JSON.stringify({
          level: 'error',
          message: 'unhandled worker error',
          path: pathname,
          error: message,
        })
      );
      return jsonResponse({ ok: false, error: 'Internal server error.' }, 500);
    }
  },
};

export default workerHandler;
