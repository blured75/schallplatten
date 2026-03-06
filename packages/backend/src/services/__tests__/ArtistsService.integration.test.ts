import { Pool } from 'pg';
import { ArtistsService } from '../ArtistsService';
import { ArtistDAO } from '../../dao/ArtistDAO';
import { failure } from '../../types/Result';
import { TechnicalError } from '../../errors/TechnicalError';
import { EntityNotFoundError } from '../../errors/EntityNotFoundError';
import { createTestPool, cleanupDatabase } from '../../dao/__tests__/test-db-config';

describe('ArtistsService - Integration Tests', () => {
  let pool: Pool;
  let service: ArtistsService;

  beforeAll(async () => {
    pool = createTestPool();
  });

  beforeEach(async () => {
    await cleanupDatabase(pool);
    service = new ArtistsService();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await pool.end();
  });

  // ─── addArtist ────────────────────────────────────────────────────────────

  describe('addArtist', () => {
    it('should create an artist and return a DTO', async () => {
      const result = await service.addArtist({ name: 'David Bowie', genre: 'Rock' });

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.name).toBe('David Bowie');
      expect(result.data.genre).toBe('Rock');
      expect(result.data.id).toBeDefined();
    });

    it('should return failure when DAO create fails', async () => {
      jest.spyOn(ArtistDAO.prototype, 'create').mockResolvedValueOnce(
        failure(new TechnicalError(new Error('DB error')))
      );

      const result = await service.addArtist({ name: 'Test' });
      expect(result.success).toBe(false);
    });
  });

  // ─── getArtistById ────────────────────────────────────────────────────────

  describe('getArtistById', () => {
    it('should return artist DTO for existing artist', async () => {
      const createResult = await new ArtistDAO().create({ name: 'Pink Floyd' });
      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const result = await service.getArtistById(createResult.data.id);

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.name).toBe('Pink Floyd');
    });

    it('should return failure for non-existent artist', async () => {
      const result = await service.getArtistById('00000000-0000-0000-0000-000000000000');
      expect(result.success).toBe(false);
    });

    it('should return failure when DAO findById fails', async () => {
      jest.spyOn(ArtistDAO.prototype, 'findById').mockResolvedValueOnce(
        failure(new TechnicalError(new Error('DB error')))
      );

      const result = await service.getArtistById('any-id');
      expect(result.success).toBe(false);
    });
  });

  // ─── getArtistsByName ─────────────────────────────────────────────────────

  describe('getArtistsByName', () => {
    it('should return matching artists', async () => {
      await new ArtistDAO().create({ name: 'The Beatles' });

      const result = await service.getArtistsByName('Beatles');

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.length).toBeGreaterThanOrEqual(1);
      expect(result.data[0].name).toBe('The Beatles');
    });

    it('should return empty array when no match', async () => {
      const result = await service.getArtistsByName('Nonexistent');

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data).toEqual([]);
    });

    it('should return failure when DAO findByName fails', async () => {
      jest.spyOn(ArtistDAO.prototype, 'findByName').mockResolvedValueOnce(
        failure(new TechnicalError(new Error('DB error')))
      );

      const result = await service.getArtistsByName('X');
      expect(result.success).toBe(false);
    });
  });

  // ─── listArtists ─────────────────────────────────────────────────────────

  describe('listArtists', () => {
    it('should return all artists as DTOs', async () => {
      await new ArtistDAO().create({ name: 'Artist A' });
      await new ArtistDAO().create({ name: 'Artist B' });

      const result = await service.listArtists();

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.length).toBeGreaterThanOrEqual(2);
    });

    it('should return empty array when no artists', async () => {
      const result = await service.listArtists();

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(Array.isArray(result.data)).toBe(true);
    });

    it('should return failure when DAO listAll fails', async () => {
      jest.spyOn(ArtistDAO.prototype, 'listAll').mockResolvedValueOnce(
        failure(new TechnicalError(new Error('DB error')))
      );

      const result = await service.listArtists();
      expect(result.success).toBe(false);
    });
  });

  // ─── updateArtist ─────────────────────────────────────────────────────────

  describe('updateArtist', () => {
    it('should update and return the updated DTO', async () => {
      const createResult = await new ArtistDAO().create({ name: 'Original' });
      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const result = await service.updateArtist(createResult.data.id, {
        name: 'Updated',
        genre: 'Jazz',
      });

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.name).toBe('Updated');
      expect(result.data.genre).toBe('Jazz');
    });

    it('should return failure for non-existent artist', async () => {
      const result = await service.updateArtist('00000000-0000-0000-0000-000000000000', {
        name: 'X',
      });
      expect(result.success).toBe(false);
    });

    it('should return failure when DAO update fails', async () => {
      jest.spyOn(ArtistDAO.prototype, 'update').mockResolvedValueOnce(
        failure(new TechnicalError(new Error('DB error')))
      );

      const result = await service.updateArtist('any-id', { name: 'X' });
      expect(result.success).toBe(false);
    });
  });

  // ─── deleteArtist ─────────────────────────────────────────────────────────

  describe('deleteArtist', () => {
    it('should delete and return the deleted artist DTO', async () => {
      const createResult = await new ArtistDAO().create({ name: 'To Delete' });
      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const result = await service.deleteArtist(createResult.data.id);

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.name).toBe('To Delete');

      // Should no longer exist
      const findResult = await service.getArtistById(createResult.data.id);
      expect(findResult.success).toBe(false);
    });

    it('should return failure for non-existent artist', async () => {
      const result = await service.deleteArtist('00000000-0000-0000-0000-000000000000');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeInstanceOf(EntityNotFoundError);
      }
    });

    it('should return failure when DAO delete fails', async () => {
      jest.spyOn(ArtistDAO.prototype, 'delete').mockResolvedValueOnce(
        failure(new TechnicalError(new Error('DB error')))
      );

      const result = await service.deleteArtist('any-id');
      expect(result.success).toBe(false);
    });
  });
});
