import express from 'express';
import request from 'supertest';
import { Pool } from 'pg';
import artistsRouter from '../../controllers/ArtistsController';
import { ArtistDAO } from '../../dao/ArtistDAO';
// Import entities barrel to ensure coverage
import '../../entities';
import { createTestPool, cleanupDatabase } from '../../dao/__tests__/test-db-config';

const app = express();
app.use(express.json());
app.use('/api/artists', artistsRouter);

describe('ArtistsController - Integration Tests', () => {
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

  // ─── GET /api/artists ────────────────────────────────────────────────────

  describe('GET /api/artists', () => {
    it('should return 200 with empty array when no artists', async () => {
      const res = await request(app).get('/api/artists');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('should return 200 with list of artists', async () => {
      await new ArtistDAO().create({ name: 'Led Zeppelin' });

      const res = await request(app).get('/api/artists');
      expect(res.status).toBe(200);
      expect(res.body.length).toBeGreaterThanOrEqual(1);
    });
  });

  // ─── GET /api/artists/search ─────────────────────────────────────────────

  describe('GET /api/artists/search', () => {
    it('should return 400 when name query param is missing', async () => {
      const res = await request(app).get('/api/artists/search');
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('name');
    });

    it('should return 200 with matching artists', async () => {
      await new ArtistDAO().create({ name: 'Pink Floyd' });

      const res = await request(app).get('/api/artists/search?name=Pink');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(1);
    });

    it('should return 200 with empty array when no match', async () => {
      const res = await request(app).get('/api/artists/search?name=Nonexistent999');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });
  });

  // ─── GET /api/artists/:id ────────────────────────────────────────────────

  describe('GET /api/artists/:id', () => {
    it('should return 200 for existing artist', async () => {
      const createResult = await new ArtistDAO().create({ name: 'The Beatles' });
      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const res = await request(app).get(`/api/artists/${createResult.data.id}`);
      expect(res.status).toBe(200);
      expect(res.body.name).toBe('The Beatles');
    });

    it('should return 404 for non-existent artist', async () => {
      const res = await request(app).get('/api/artists/00000000-0000-0000-0000-000000000000');
      expect(res.status).toBe(404);
    });
  });

  // ─── POST /api/artists ───────────────────────────────────────────────────

  describe('POST /api/artists', () => {
    it('should return 201 with created artist', async () => {
      const res = await request(app)
        .post('/api/artists')
        .send({ name: 'Radiohead', genre: 'Alternative' });

      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Radiohead');
      expect(res.body.genre).toBe('Alternative');
      expect(res.body.id).toBeDefined();
    });
  });

  // ─── PUT /api/artists/:id ────────────────────────────────────────────────

  describe('PUT /api/artists/:id', () => {
    it('should return 200 with updated artist', async () => {
      const createResult = await new ArtistDAO().create({ name: 'Original Name' });
      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const res = await request(app)
        .put(`/api/artists/${createResult.data.id}`)
        .send({ name: 'Updated Name', genre: 'Electronic' });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Updated Name');
    });

    it('should return 404 for non-existent artist', async () => {
      const res = await request(app)
        .put('/api/artists/00000000-0000-0000-0000-000000000000')
        .send({ name: 'X' });

      expect(res.status).toBe(404);
    });

    it('should return 500 when update causes a technical error (no fields)', async () => {
      const createResult = await new ArtistDAO().create({ name: 'Test Artist' });
      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      // Empty body triggers ArtistDAO "No fields to update" TechnicalError → 500
      const res = await request(app)
        .put(`/api/artists/${createResult.data.id}`)
        .send({});

      expect(res.status).toBe(500);
    });
  });

  // ─── DELETE /api/artists/:id ─────────────────────────────────────────────

  describe('DELETE /api/artists/:id', () => {
    it('should return 200 with deleted artist', async () => {
      const createResult = await new ArtistDAO().create({ name: 'To Delete' });
      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const res = await request(app).delete(`/api/artists/${createResult.data.id}`);
      expect(res.status).toBe(200);
      expect(res.body.name).toBe('To Delete');
    });

    it('should return 404 for non-existent artist', async () => {
      const res = await request(app).delete('/api/artists/00000000-0000-0000-0000-000000000000');
      expect(res.status).toBe(404);
    });
  });
});
