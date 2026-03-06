/**
 * Seed script — creates 50 artists then 1 000 random records linked to them.
 *
 * Usage (backend must be running):
 *   npm run seed                         # targets http://localhost:3000
 *   BASE_URL=http://localhost:4000 npm run seed
 */

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';
const CONCURRENCY = 10; // parallel requests in flight at once
const RECORD_COUNT = 1000;

// ─── Random data pools ────────────────────────────────────────────────────────

const GENRES = [
  'Jazz', 'Rock', 'Classical', 'Electronic', 'Hip-Hop', 'Soul', 'Blues',
  'Reggae', 'Metal', 'Folk', 'Country', 'R&B', 'Pop', 'Punk', 'Ambient',
];

const FIRST_NAMES = [
  'Miles', 'Nina', 'David', 'Aretha', 'John', 'Billie', 'Frank', 'Ella',
  'Ray', 'Jimi', 'Janis', 'Lou', 'Patti', 'Brian', 'Leonard', 'Joni',
  'Bob', 'Dusty', 'Sly', 'Fela', 'Chet', 'Ornette', 'Sun', 'Hank',
];

const LAST_NAMES = [
  'Davis', 'Simone', 'Bowie', 'Franklin', 'Coltrane', 'Holiday', 'Sinatra',
  'Fitzgerald', 'Charles', 'Hendrix', 'Joplin', 'Reed', 'Smith', 'Eno',
  'Cohen', 'Mitchell', 'Dylan', 'Springfield', 'Stone', 'Kuti', 'Baker',
  'Coleman', 'Ra', 'Williams',
];

const LABELS = [
  'Blue Note', 'Columbia', 'Impulse!', 'Motown', 'Sub Pop', 'Rough Trade',
  'ECM', 'XL Recordings', 'Warp', 'Island', 'Capitol', 'Atlantic',
  'Stax', 'Chess', 'Factory', 'Creation', 'Def Jam', '4AD',
];

const TITLE_PREFIXES = [
  'Songs of', 'The', 'A Night in', 'Portrait of', 'Live at', 'Electric',
  'Blue', 'Dark Side of', 'Return to', 'Journey Through', 'Voices from',
  'Dreams of', 'Echoes of', 'After', 'Before', 'Beyond',
];

const TITLE_NOUNS = [
  'Forever', 'Yesterday', 'Tomorrow', 'Midnight', 'Silence', 'the Moon',
  'the Sun', 'the Rain', 'Love', 'Time', 'the Street', 'Memory',
  'the Sea', 'the City', 'Infinity', 'the Storm', 'Grace', 'the Dark',
];

const RECORD_TYPES = ['VINYL', 'CD'] as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pick<T>(arr: ReadonlyArray<T>): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickMany<T>(arr: T[], min: number, max: number): T[] {
  const count = min + Math.floor(Math.random() * (max - min + 1));
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

function randomYear(from: number, to: number): string {
  const y = from + Math.floor(Math.random() * (to - from + 1));
  const m = String(1 + Math.floor(Math.random() * 12)).padStart(2, '0');
  const d = String(1 + Math.floor(Math.random() * 28)).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`POST ${path} → ${res.status} ${text}`);
  }
  return res.json() as Promise<T>;
}

/** Run at most `concurrency` promises at a time from a list of thunks. */
async function pool<T>(
  tasks: Array<() => Promise<T>>,
  concurrency: number,
  onProgress?: (done: number, total: number) => void,
): Promise<T[]> {
  const results: T[] = [];
  let index = 0;

  async function worker() {
    while (index < tasks.length) {
      const i = index++;
      results[i] = await tasks[i]();
      onProgress?.(results.filter(Boolean).length, tasks.length);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, worker));
  return results;
}

function progress(label: string, done: number, total: number) {
  const pct = Math.round((done / total) * 100);
  process.stdout.write(`\r  ${label}: ${done}/${total} (${pct}%)`);
  if (done === total) process.stdout.write('\n');
}

// ─── Main ─────────────────────────────────────────────────────────────────────

interface ArtistResponse { id: number; name: string; }
interface RecordResponse { id: number; title: string; }

async function main() {
  console.log(`\n🌱 Seeding against ${BASE_URL}\n`);

  // 1. Health check
  const health = await fetch(`${BASE_URL}/health`);
  if (!health.ok) throw new Error(`Server not reachable at ${BASE_URL}`);

  // 2. Create artists (50)
  const artistCount = 50;
  console.log(`Creating ${artistCount} artists…`);

  const artistTasks = Array.from({ length: artistCount }, () => () =>
    post<ArtistResponse>('/api/artists', {
      name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      genre: pick(GENRES),
      birthDate: Math.random() > 0.3 ? randomYear(1920, 1990) : undefined,
    }),
  );

  const artists = await pool(artistTasks, CONCURRENCY, (d, t) =>
    progress('artists', d, t),
  );

  console.log(`  ✓ ${artists.length} artists created`);

  // 3. Create records (1 000), each linked to 1–3 random artists
  console.log(`\nCreating ${RECORD_COUNT} records…`);

  const recordTasks = Array.from({ length: RECORD_COUNT }, (_, i) => () => {
    const linkedArtists = pickMany(artists, 1, 3);
    return post<RecordResponse>('/api/records', {
      title: `${pick(TITLE_PREFIXES)} ${pick(TITLE_NOUNS)}`,
      type: pick(RECORD_TYPES),
      date: Math.random() > 0.2 ? randomYear(1950, 2024) : undefined,
      label: Math.random() > 0.3 ? pick(LABELS) : undefined,
      refLabel: Math.random() > 0.6 ? `CAT-${String(i + 1).padStart(5, '0')}` : undefined,
      artistIds: linkedArtists.map((a) => a.id),
    });
  });

  const records = await pool(recordTasks, CONCURRENCY, (d, t) =>
    progress('records', d, t),
  );

  console.log(`  ✓ ${records.length} records created`);
  console.log('\n✅ Seed complete!\n');
}

main().catch((err) => {
  console.error('\n❌', err.message);
  process.exit(1);
});
