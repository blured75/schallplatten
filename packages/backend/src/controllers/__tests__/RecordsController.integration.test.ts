import express from 'express';
import request from 'supertest';
import { Pool } from 'pg';
import recordsRouter from '../../controllers/RecordsController';
import { ArtistDAO } from '../../dao/ArtistDAO';
import { createTestPool, cleanupDatabase } from '../../dao/__tests__/test-db-config';

const app = express();
app.use(express.json());
app.use('/api/records', recordsRouter);

describe('RecordsController - Integration Tests', () => {
  let pool: Pool;

  beforeAll(async () => {
    pool = createTestPool();
  });

  beforeEach(async () => {
    await cleanupDatabase(pool);
  });

  afterAll(async () => {
    await pool.end();
  });

  // ─── GET /api/records ────────────────────────────────────────────────────

  describe('GET /api/records', () => {
    it('should return 200 with empty array when no records', async () => {
      const res = await request(app).get('/api/records');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('should return 200 with all records', async () => {
      await request(app).post('/api/records').send({ title: 'Album 1', type: 'VINYL' });
      await request(app).post('/api/records').send({ title: 'Album 2', type: 'CD' });

      const res = await request(app).get('/api/records');
      expect(res.status).toBe(200);
      expect(res.body.length).toBeGreaterThanOrEqual(2);
    });

    it('should filter by type', async () => {
      await request(app).post('/api/records').send({ title: 'Vinyl Album', type: 'VINYL' });
      await request(app).post('/api/records').send({ title: 'CD Album', type: 'CD' });

      const res = await request(app).get('/api/records?type=VINYL');
      expect(res.status).toBe(200);
      expect(res.body.every((r: { type: string }) => r.type === 'VINYL')).toBe(true);
    });

    it('should filter by label', async () => {
      await request(app).post('/api/records').send({ title: 'EMI Album', type: 'VINYL', label: 'EMI' });
      await request(app).post('/api/records').send({ title: 'Other Album', type: 'CD', label: 'Other' });

      const res = await request(app).get('/api/records?label=EMI');
      expect(res.status).toBe(200);
      expect(res.body.every((r: { label: string }) => r.label === 'EMI')).toBe(true);
    });

    it('should filter by artist name', async () => {
      const artistResult = await new ArtistDAO().create({ name: 'Radiohead' });
      expect(artistResult.success).toBe(true);
      if (!artistResult.success) return;

      await request(app).post('/api/records').send({
        title: 'OK Computer',
        type: 'VINYL',
        artistIds: [artistResult.data.id],
      });
      await request(app).post('/api/records').send({ title: 'Other Album', type: 'CD' });

      const res = await request(app).get('/api/records?artist=Radiohead');
      expect(res.status).toBe(200);
      expect(res.body.length).toBe(1);
      expect(res.body[0].title).toBe('OK Computer');
    });
  });

  // ─── GET /api/records/:id ────────────────────────────────────────────────

  describe('GET /api/records/:id', () => {
    it('should return 200 for existing record', async () => {
      const postRes = await request(app)
        .post('/api/records')
        .send({ title: 'Test Album', type: 'VINYL' });
      expect(postRes.status).toBe(201);

      const res = await request(app).get(`/api/records/${postRes.body.id}`);
      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Test Album');
    });

    it('should return 404 for non-existent record', async () => {
      const res = await request(app).get('/api/records/00000000-0000-0000-0000-000000000000');
      expect(res.status).toBe(404);
    });
  });

  // ─── POST /api/records ───────────────────────────────────────────────────

  describe('POST /api/records', () => {
    it('should return 201 with created record', async () => {
      const res = await request(app).post('/api/records').send({
        title: 'Dark Side of the Moon',
        type: 'VINYL',
        label: 'Harvest',
      });

      expect(res.status).toBe(201);
      expect(res.body.title).toBe('Dark Side of the Moon');
      expect(res.body.label).toBe('Harvest');
      expect(res.body.id).toBeDefined();
    });

    it('should return 201 with record and artists', async () => {
      const artistResult = await new ArtistDAO().create({ name: 'Pink Floyd' });
      expect(artistResult.success).toBe(true);
      if (!artistResult.success) return;

      const res = await request(app).post('/api/records').send({
        title: 'The Wall',
        type: 'VINYL',
        artistIds: [artistResult.data.id],
      });

      expect(res.status).toBe(201);
      expect(res.body.artists).toHaveLength(1);
      expect(res.body.artists[0].name).toBe('Pink Floyd');
    });

    it('should return 500 when record type is invalid (DB constraint violation)', async () => {
      const res = await request(app).post('/api/records').send({
        title: 'Bad Album',
        type: 'CASSETTE',
      });

      expect(res.status).toBe(500);
    });
  });

  // ─── PUT /api/records/:id ────────────────────────────────────────────────

  describe('PUT /api/records/:id', () => {
    it('should return 200 with updated record', async () => {
      const postRes = await request(app)
        .post('/api/records')
        .send({ title: 'Old Title', type: 'CD' });
      expect(postRes.status).toBe(201);

      const res = await request(app)
        .put(`/api/records/${postRes.body.id}`)
        .send({ title: 'New Title', label: 'New Label' });

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('New Title');
      expect(res.body.label).toBe('New Label');
    });

    it('should return 404 for non-existent record', async () => {
      const res = await request(app)
        .put('/api/records/00000000-0000-0000-0000-000000000000')
        .send({ title: 'X' });

      expect(res.status).toBe(404);
    });

    it('should return 500 when artist not found during update', async () => {
      const postRes = await request(app)
        .post('/api/records')
        .send({ title: 'Album', type: 'VINYL' });
      expect(postRes.status).toBe(201);

      // Pass a non-existent artistId — service will fail with "Artist not found"
      const res = await request(app)
        .put(`/api/records/${postRes.body.id}`)
        .send({ artistIds: ['00000000-0000-0000-0000-000000000000'] });

      expect(res.status).toBe(500);
    });
  });

  // ─── DELETE /api/records/:id ─────────────────────────────────────────────

  describe('DELETE /api/records/:id', () => {
    it('should return 200 with deleted record', async () => {
      const postRes = await request(app)
        .post('/api/records')
        .send({ title: 'To Delete', type: 'CD' });
      expect(postRes.status).toBe(201);

      const res = await request(app).delete(`/api/records/${postRes.body.id}`);
      expect(res.status).toBe(200);
      expect(res.body.title).toBe('To Delete');
    });

    it('should return 404 for non-existent record', async () => {
      const res = await request(app).delete('/api/records/00000000-0000-0000-0000-000000000000');
      expect(res.status).toBe(404);
    });
  });
});
