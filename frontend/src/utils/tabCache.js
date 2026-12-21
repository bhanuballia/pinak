import axios from 'axios';

const MAX_ENTRIES = 64;
const responseCache = new Map();
const inFlightRequests = new Map();

function getCache(key) {
  if (!responseCache.has(key)) return null;
  const val = responseCache.get(key);
  // Refresh LRU position
  responseCache.delete(key);
  responseCache.set(key, val);
  return val;
}

function setCache(key, value) {
  if (responseCache.has(key)) responseCache.delete(key);
  responseCache.set(key, value);
  while (responseCache.size > MAX_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    responseCache.delete(oldestKey);
  }
}

export function buildVimshottariKey({ date, time, tz, lat, lon, moon_lon, levels, transit_date }) {
  const transitDay = typeof transit_date === 'string' && transit_date.length >= 13
    ? transit_date.slice(0, 13)
    : new Date().toISOString().slice(0, 10);
  return `vim|${date}|${time}|${tz}|${lat}|${lon}|${moon_lon}|${levels}|${transitDay}`;
}

export function fetchVimshottariTableCached(params) {
  const key = buildVimshottariKey(params);
  const cached = getCache(key);
  if (cached) return Promise.resolve(cached);

  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }

  const req = fetch('/api/vimshottari-table', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })
    .then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then(json => {
      setCache(key, json);
      inFlightRequests.delete(key);
      return json;
    })
    .catch(err => {
      inFlightRequests.delete(key);
      throw err;
    });

  inFlightRequests.set(key, req);
  return req;
}

export function fetchDashaReportCached(params) {
  const today = new Date().toISOString().slice(0, 10);
  const key = `dasha_rep|${params.date}|${params.time}|${params.tz}|${today}`;
  const cached = getCache(key);
  if (cached) return Promise.resolve(cached);

  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }

  const req = axios.post('/api/dasha-report', params)
    .then(res => {
      setCache(key, res.data);
      inFlightRequests.delete(key);
      return res.data;
    })
    .catch(err => {
      inFlightRequests.delete(key);
      throw err;
    });

  inFlightRequests.set(key, req);
  return req;
}

export function prefetchVimshottariForWorksheet(worksheetData) {
  if (!worksheetData) return;
  const basic = worksheetData?.basic_details || {};
  const meta = worksheetData?.meta || {};

  const date = basic.birth_date || meta.date || '1990-10-01';
  let time = basic.birth_time || meta.time || '12:00:00';
  if (time && time.split(':').length === 2) time = time + ':00';

  const tz = parseFloat(basic.tz_offset ?? meta.tz_offset ?? 5.5);
  const lat = parseFloat(basic.lat ?? 28.6);
  const lon = parseFloat(basic.lon ?? 77.2);
  const moonPos = (worksheetData.planet_positions || []).find(p => p.planet === 'Moon');
  const moon_lon = moonPos?.degree ?? -1;

  // Fire-and-forget background prefetch for 5-level Vimshottari
  fetchVimshottariTableCached({
    date,
    time,
    tz,
    lat,
    lon,
    moon_lon,
    levels: 5,
    transit_date: null,
  }).catch(() => {});
}
