import { DateTime } from 'luxon';
import type {
  CreateArtistDto,
  CreateRecordDto,
  GetArtistDto,
  GetRecordDto,
  UpdateArtistDto,
  UpdateRecordDto,
} from './types';

const BASE = '/api';

/**
 * Pre-process an object, converting any Date values to local YYYY-MM-DD strings,
 * then JSON.stringify it. We can't use the replacer function for this because
 * JSON.stringify calls Date.prototype.toJSON() before invoking the replacer,
 * so `value instanceof Date` is always false inside a replacer.
 */
function deepReplaceDates(value: unknown): unknown {
  if (value instanceof Date) {
    // Store date-only values as UTC so they are timezone-agnostic
    return DateTime.fromJSDate(value, { zone: 'utc' }).toISODate();
  }
  if (Array.isArray(value)) return value.map(deepReplaceDates);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, deepReplaceDates(v)]),
    );
  }
  return value;
}

function serialize(data: unknown): string {
  return JSON.stringify(deepReplaceDates(data));
}

/** Parse a date-only or full ISO string from the API into a UTC-midnight Date. */
function parseDateStr(value: string | undefined): Date | undefined {
  if (!value) return undefined;
  // Always interpret as UTC so the Date is timezone-agnostic
  return DateTime.fromISO(value, { zone: 'utc' }).toJSDate();
}

// Raw shapes returned by the API (dates are strings in JSON)
type RawArtistDto = Omit<GetArtistDto, 'birthDate'> & { birthDate?: string };
type RawRecordDto = Omit<GetRecordDto, 'date' | 'artists'> & { date?: string; artists?: RawArtistDto[] };

function parseArtist(a: RawArtistDto): GetArtistDto {
  return { ...a, birthDate: parseDateStr(a.birthDate) };
}

function parseRecord(r: RawRecordDto): GetRecordDto {
  return {
    ...r,
    date: parseDateStr(r.date),
    artists: r.artists?.map(parseArtist),
  };
}

// TODO: Avoid to throw errors from this function and instead return a Result type 
// so the UI can handle it more gracefully.
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...init,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`${res.status} ${text}`);
  }

  // 204 No Content
  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
}

/* ────────────────────────────── Records API ──────────────────────────────── */
export const recordsApi = {
  async list(): Promise<GetRecordDto[]> {
    const records = await request<RawRecordDto[]>('/records');
    return records.map(parseRecord);
  },

  async get(id: number): Promise<GetRecordDto> {
    const record = await request<RawRecordDto>(`/records/${id}`);
    return parseRecord(record);
  },

  async create(dto: CreateRecordDto): Promise<GetRecordDto> {
    const record = await request<RawRecordDto>('/records', { method: 'POST', body: serialize(dto) });
    return parseRecord(record);
  },

  async update(id: number, dto: UpdateRecordDto): Promise<GetRecordDto> {
    const record = await request<RawRecordDto>(`/records/${id}`, { method: 'PUT', body: serialize(dto) });
    return parseRecord(record);
  },

  delete(id: number): Promise<void> {
    return request(`/records/${id}`, { method: 'DELETE' });
  },
};

/* ────────────────────────────── Artists API ──────────────────────────────── */

export const artistsApi = {
  async list(): Promise<GetArtistDto[]> {
    const artists = await request<RawArtistDto[]>('/artists');
    return artists.map(parseArtist);
  },

  async search(name: string): Promise<GetArtistDto[]> {
    const artists = await request<RawArtistDto[]>(`/artists/search?name=${encodeURIComponent(name)}`);
    return artists.map(parseArtist);
  },

  async get(id: number): Promise<GetArtistDto> {
    const artist = await request<RawArtistDto>(`/artists/${id}`);
    return parseArtist(artist);
  },

  async create(dto: CreateArtistDto): Promise<GetArtistDto> {
    const artist = await request<RawArtistDto>('/artists', { method: 'POST', body: serialize(dto) });
    return parseArtist(artist);
  },

  async update(id: number, dto: UpdateArtistDto): Promise<GetArtistDto> {
    const artist = await request<RawArtistDto>(`/artists/${id}`, { method: 'PUT', body: serialize(dto) });
    return parseArtist(artist);
  },

  delete(id: number): Promise<void> {
    return request(`/artists/${id}`, { method: 'DELETE' });
  },
};
