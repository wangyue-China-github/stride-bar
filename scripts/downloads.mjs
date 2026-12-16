import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const METRICS_FILE = path.join(ROOT, 'metrics', 'downloads.json');
const CHUNK_DAYS = 365;
const TIMEOUT_MS = 20_000;

const pkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));
const PACKAGE = pkg.name;

const SOURCES = [
  { key: 'npm', api: 'https://api.npmjs.org/downloads' },
  { key: 'npmmirror', api: 'https://registry.npmmirror.com/downloads' },
];

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

function addDays(day, count) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

async function fetchJson(url, attempts = 2) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { accept: 'application/json', 'user-agent': `${PACKAGE}-stats` },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      if (attempt < attempts) {
        await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
      }
    }
  }
  throw new Error(`${url} -> ${lastError?.message ?? lastError}`);
}

async function readMetrics() {
  try {
    return JSON.parse(await readFile(METRICS_FILE, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

async function resolveStart(previous, endDay) {
  const known = previous?.npm?.daily?.[0]?.day ?? previous?.npmmirror?.daily?.[0]?.day;
  if (known) return known;
  try {
    const meta = await fetchJson(`https://registry.npmjs.org/${encodeURIComponent(PACKAGE)}`);
    const created = meta?.time?.created?.slice(0, 10);
    if (created && created <= endDay) return created;
  } catch (error) {
    console.warn(`warning: could not read package creation date (${error.message})`);
  }
  return addDays(endDay, -29);
}

async function collect(source, startDay, endDay, previousSource) {
  const slug = encodeURIComponent(PACKAGE);
  const [day, week, month] = await Promise.all([
    fetchJson(`${source.api}/point/last-day/${slug}`),
    fetchJson(`${source.api}/point/last-week/${slug}`),
    fetchJson(`${source.api}/point/last-month/${slug}`),
  ]);

  const daily = new Map((previousSource?.daily ?? []).map((item) => [item.day, item.downloads]));
  for (let cursor = startDay; cursor <= endDay; cursor = addDays(cursor, CHUNK_DAYS)) {
    const chunkLimit = addDays(cursor, CHUNK_DAYS - 1);
    const last = chunkLimit < endDay ? chunkLimit : endDay;
    const range = await fetchJson(`${source.api}/range/${cursor}:${last}/${slug}`);
    for (const point of range.downloads ?? []) {
      if (typeof point.day === 'string' && Number.isFinite(point.downloads)) {
        daily.set(point.day, Math.max(0, point.downloads));
      }
    }
  }

  const points = [...daily.entries()]
    .filter(([day]) => day >= startDay && day <= endDay)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, downloads]) => ({ day, downloads }));

  return {
    lastDay: day.downloads ?? 0,
    lastWeek: week.downloads ?? 0,
    lastMonth: month.downloads ?? 0,
    total: points.reduce((sum, point) => sum + point.downloads, 0),
    daily: points,
  };
}

const endDay = todayUtc();
const previous = await readMetrics();
const startDay = await resolveStart(previous, endDay);
const next = { package: PACKAGE, updatedAt: new Date().toISOString() };
const failures = [];
let succeeded = 0;

for (const source of SOURCES) {
  try {
    next[source.key] = await collect(source, startDay, endDay, previous?.[source.key]);
    succeeded += 1;
  } catch (error) {
    failures.push(`${source.key}: ${error.message}`);
    if (previous?.[source.key]) next[source.key] = previous[source.key];
  }
}

if (succeeded === 0) {
  console.error(`Failed to collect download stats:\n- ${failures.join('\n- ')}`);
  process.exit(1);
}

await mkdir(path.dirname(METRICS_FILE), { recursive: true });
await writeFile(METRICS_FILE, `${JSON.stringify(next, null, 2)}\n`);

console.log(`Download stats for ${PACKAGE} (${endDay})`);
for (const source of SOURCES) {
  const stats = next[source.key];
  if (!stats) {
    console.log(`  ${source.key.padEnd(9)} unavailable`);
    continue;
  }
  console.log(
    `  ${source.key.padEnd(9)} last day ${stats.lastDay} | last week ${stats.lastWeek} | last month ${stats.lastMonth} | total ${stats.total}`,
  );
}
for (const failure of failures) console.warn(`  warning: ${failure}`);
