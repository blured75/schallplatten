import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { artistsApi, recordsApi } from '../../api/client';

describe('API client', () => {
  const mockFetch = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  function makeOkResponse(body: unknown, status = 200) {
    return {
      ok: true,
      status,
      statusText: 'OK',
      json: () => Promise.resolve(body),
      text: () => Promise.resolve(JSON.stringify(body)),
    } as unknown as Response;
  }

  function makeErrorResponse(textBehavior: 'success' | 'reject' = 'success') {
    return {
      ok: false,
      status: 404,
      statusText: 'Not Found',
      json: () => Promise.reject(new Error('no json')),
      text:
        textBehavior === 'success'
          ? () => Promise.resolve('body error text')
          : () => Promise.reject(new Error('stream failed')),
    } as unknown as Response;
  }

  // ── request() internals ──────────────────────────────────────────────────

  it('throws using response text when !ok and text() resolves', async () => {
    mockFetch.mockResolvedValueOnce(makeErrorResponse('success'));
    await expect(recordsApi.list()).rejects.toThrow('404 body error text');
  });

  it('falls back to statusText when !ok and text() rejects', async () => {
    mockFetch.mockResolvedValueOnce(makeErrorResponse('reject'));
    await expect(recordsApi.list()).rejects.toThrow('404 Not Found');
  });

  it('returns undefined for status 204 (No Content)', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, status: 204, json: vi.fn(), text: vi.fn() });
    const result = await recordsApi.delete(1);
    expect(result).toBeUndefined();
  });

  it('merges caller headers with default Content-Type', async () => {
    mockFetch.mockResolvedValueOnce(makeOkResponse([]));
    await recordsApi.list();
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/records',
      expect.objectContaining({ headers: expect.objectContaining({ 'Content-Type': 'application/json' }) }),
    );
  });

  // ── recordsApi ────────────────────────────────────────────────────────────

  describe('recordsApi', () => {
    const record = { id: 1, title: 'Kind of Blue', type: 'vinyl' };

    it('list() → GET /api/records', async () => {
      mockFetch.mockResolvedValueOnce(makeOkResponse([record]));
      const result = await recordsApi.list();
      expect(mockFetch).toHaveBeenCalledWith('/api/records', expect.any(Object));
      expect(result).toEqual([record]);
    });

    it('get() → GET /api/records/:id', async () => {
      mockFetch.mockResolvedValueOnce(makeOkResponse(record));
      const result = await recordsApi.get(1);
      expect(mockFetch).toHaveBeenCalledWith('/api/records/1', expect.any(Object));
      expect(result).toEqual(record);
    });

    it('create() → POST /api/records with body', async () => {
      const dto = { title: 'Kind of Blue', type: 'vinyl' };
      mockFetch.mockResolvedValueOnce(makeOkResponse({ id: 1, ...dto }));
      const result = await recordsApi.create(dto);
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/records',
        expect.objectContaining({ method: 'POST', body: JSON.stringify(dto) }),
      );
      expect(result).toMatchObject(dto);
    });

    it('update() → PUT /api/records/:id with body', async () => {
      const dto = { title: 'Updated Title' };
      mockFetch.mockResolvedValueOnce(makeOkResponse({ ...record, ...dto }));
      await recordsApi.update(1, dto);
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/records/1',
        expect.objectContaining({ method: 'PUT', body: JSON.stringify(dto) }),
      );
    });

    it('delete() → DELETE /api/records/:id → undefined', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, status: 204, json: vi.fn(), text: vi.fn() });
      const result = await recordsApi.delete(1);
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/records/1',
        expect.objectContaining({ method: 'DELETE' }),
      );
      expect(result).toBeUndefined();
    });
  });

  // ── artistsApi ────────────────────────────────────────────────────────────

  describe('artistsApi', () => {
    const artist = { id: 1, name: 'Miles Davis' };

    it('list() → GET /api/artists', async () => {
      mockFetch.mockResolvedValueOnce(makeOkResponse([artist]));
      const result = await artistsApi.list();
      expect(mockFetch).toHaveBeenCalledWith('/api/artists', expect.any(Object));
      expect(result).toEqual([artist]);
    });

    it('search() → GET /api/artists/search with encoded name', async () => {
      mockFetch.mockResolvedValueOnce(makeOkResponse([artist]));
      await artistsApi.search('Miles Davis');
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/artists/search?name=Miles%20Davis',
        expect.any(Object),
      );
    });

    it('get() → GET /api/artists/:id', async () => {
      mockFetch.mockResolvedValueOnce(makeOkResponse(artist));
      await artistsApi.get(1);
      expect(mockFetch).toHaveBeenCalledWith('/api/artists/1', expect.any(Object));
    });

    it('create() → POST /api/artists', async () => {
      const dto = { name: 'Miles Davis' };
      mockFetch.mockResolvedValueOnce(makeOkResponse({ id: 1, ...dto }));
      await artistsApi.create(dto);
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/artists',
        expect.objectContaining({ method: 'POST', body: JSON.stringify(dto) }),
      );
    });

    it('update() → PUT /api/artists/:id', async () => {
      const dto = { name: 'Miles D.' };
      mockFetch.mockResolvedValueOnce(makeOkResponse({ id: 1, ...dto }));
      await artistsApi.update(1, dto);
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/artists/1',
        expect.objectContaining({ method: 'PUT', body: JSON.stringify(dto) }),
      );
    });

    it('delete() → DELETE /api/artists/:id → undefined', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, status: 204, json: vi.fn(), text: vi.fn() });
      const result = await artistsApi.delete(1);
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/artists/1',
        expect.objectContaining({ method: 'DELETE' }),
      );
      expect(result).toBeUndefined();
    });
  });
});
