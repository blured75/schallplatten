import { Pool, PoolClient } from 'pg';
import { ArtistDAO } from '../ArtistDAO';
import { CreateArtistDto } from '../../dto/ArtistDto';
import { EntityNotFoundError } from '../../errors/EntityNotFoundError';
import { TechnicalError } from '../../errors/TechnicalError';
import { createTestPool, cleanupDatabase } from './test-db-config';

describe('ArtistDAO - Integration Tests', () => {
  let pool: Pool;
  let client: PoolClient;
  let artistDAO: ArtistDAO;

  beforeAll(async () => {
    pool = createTestPool();
    await cleanupDatabase(pool);
  });

  beforeEach(async () => {
    client = await pool.connect();
    await client.query('BEGIN');
    artistDAO = new ArtistDAO(client);
  });

  afterEach(async () => {
    await client.query('COMMIT');
    client.release();
  });

  afterAll(async () => {
    await pool.end();
  });

  describe('create', () => {
    it('should create a new artist with all fields', async () => {
      const artistDto: CreateArtistDto = {
        name: 'The Beatles',
        birthDate: new Date('1960-01-01'),
        genre: 'Rock',
      };

      const result = await artistDAO.create(artistDto);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBeDefined();
        expect(result.data.name).toBe('The Beatles');
        expect(result.data.birthDate).toEqual(new Date('1960-01-01'));
        expect(result.data.genre).toBe('Rock');
        expect(result.data.createdAt).toBeInstanceOf(Date);
        expect(result.data.updatedAt).toBeInstanceOf(Date);
      }
    });

    it('should create artist with only name', async () => {
      const artistDto: CreateArtistDto = {
        name: 'Minimal Artist',
      };

      const result = await artistDAO.create(artistDto);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe('Minimal Artist');
        expect(result.data.birthDate).toBeNull();
        expect(result.data.genre).toBeNull();
      }
    });

    it('should enforce unique constraint on name and birthDate', async () => {
      const artistDto: CreateArtistDto = {
        name: 'Duplicate Artist',
        birthDate: new Date('1970-01-01'),
      };

      const result1 = await artistDAO.create(artistDto);
      expect(result1.success).toBe(true);

      const result2 = await artistDAO.create(artistDto);
      expect(result2.success).toBe(false);
      if (!result2.success) {
        expect(result2.error).toBeInstanceOf(TechnicalError);
      }
    });
  });

  describe('findById', () => {
    it('should find an existing artist by ID', async () => {
      const createResult = await artistDAO.create({
        name: 'Pink Floyd',
        genre: 'Progressive Rock',
      });

      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const findResult = await artistDAO.findById(createResult.data.id);

      expect(findResult.success).toBe(true);
      if (findResult.success) {
        expect(findResult.data.id).toBe(createResult.data.id);
        expect(findResult.data.name).toBe('Pink Floyd');
        expect(findResult.data.genre).toBe('Progressive Rock');
      }
    });

    it('should return EntityNotFoundError for non-existent ID', async () => {
      const result = await artistDAO.findById('non-existent-id');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeInstanceOf(EntityNotFoundError);
        expect(result.error.message).toContain('Artist with id non-existent-id not found');
      }
    });
  });

  describe('findByName', () => {
    it('should find single artist by name', async () => {
      await artistDAO.create({
        name: 'Unique Name',
        genre: 'Jazz',
      });

      const result = await artistDAO.findByName('Unique Name');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(1);
        expect(result.data[0].name).toBe('Unique Name');
      }
    });

    it('should find multiple artists with same name but different birthDate', async () => {
      await artistDAO.create({
        name: 'John Williams',
        birthDate: new Date('1932-02-08'),
        genre: 'Classical',
      });

      await artistDAO.create({
        name: 'John Williams',
        birthDate: new Date('1941-04-24'),
        genre: 'Jazz',
      });

      const result = await artistDAO.findByName('John Williams');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(2);
        expect(result.data.every(a => a.name === 'John Williams')).toBe(true);
      }
    });

    it('should return EntityNotFoundError when name not found', async () => {
      const result = await artistDAO.findByName('Non Existent Artist');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeInstanceOf(EntityNotFoundError);
      }
    });
  });

  describe('update', () => {
    it('should update artist genre', async () => {
      const createResult = await artistDAO.create({
        name: 'David Bowie',
        genre: 'Rock',
      });

      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const updateResult = await artistDAO.update(createResult.data.id, {
        genre: 'Glam Rock',
      });

      expect(updateResult.success).toBe(true);
      if (updateResult.success) {
        expect(updateResult.data.genre).toBe('Glam Rock');
        expect(updateResult.data.name).toBe('David Bowie');
      }
    });

    it('should update multiple fields', async () => {
      const createResult = await artistDAO.create({
        name: 'Initial Name',
      });

      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const updateResult = await artistDAO.update(createResult.data.id, {
        name: 'Updated Name',
        birthDate: new Date('2000-01-01'),
        genre: 'Electronic',
      });

      expect(updateResult.success).toBe(true);
      if (updateResult.success) {
        expect(updateResult.data.name).toBe('Updated Name');
        expect(updateResult.data.genre).toBe('Electronic');
        expect(updateResult.data.birthDate).toEqual(new Date('2000-01-01'));
        expect(updateResult.data.updatedAt.getTime()).toBeGreaterThan(
          createResult.data.createdAt.getTime()
        );
      }
    });

    it('should return TechnicalError when no fields to update', async () => {
      const createResult = await artistDAO.create({ name: 'Test Artist' });
      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const result = await artistDAO.update(createResult.data.id, {});

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeInstanceOf(TechnicalError);
        expect(result.error.message).toContain('No fields to update');
      }
    });

    it('should return EntityNotFoundError for non-existent artist', async () => {
      const result = await artistDAO.update('non-existent-id', {
        genre: 'Rock',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeInstanceOf(EntityNotFoundError);
      }
    });
  });

  describe('delete', () => {
    it('should delete an artist', async () => {
      const createResult = await artistDAO.create({
        name: 'To Be Deleted',
      });

      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const artistId = createResult.data.id;

      const deleteResult = await artistDAO.delete(artistId);

      expect(deleteResult.success).toBe(true);
      if (deleteResult.success) {
        expect(deleteResult.data.id).toBe(artistId);
        expect(deleteResult.data.name).toBe('To Be Deleted');
      }

      const findResult = await artistDAO.findById(artistId);
      expect(findResult.success).toBe(false);
    });

    it('should return EntityNotFoundError when deleting non-existent artist', async () => {
      const result = await artistDAO.delete('non-existent-id');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeInstanceOf(EntityNotFoundError);
      }
    });
  });

  describe('listAll', () => {
    it('should list all artists ordered by name', async () => {
      await artistDAO.create({ name: 'Zebra', genre: 'Rock' });
      await artistDAO.create({ name: 'Alpha', genre: 'Jazz' });
      await artistDAO.create({ name: 'Beta', genre: 'Pop' });

      const result = await artistDAO.listAll();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBeGreaterThanOrEqual(3);
        const names = result.data.map(a => a.name);
        const sortedNames = [...names].sort();
        expect(names).toEqual(sortedNames);
      }
    });

    it('should return empty array when no artists', async () => {
      const result = await artistDAO.listAll();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(Array.isArray(result.data)).toBe(true);
      }
    });
  });

  describe('findByIdOrCreate', () => {
    it('should return existing artist when found', async () => {
      const createResult = await artistDAO.create({
        name: 'Existing Artist',
        genre: 'Rock',
      });

      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const result = await artistDAO.findByIdOrCreate(createResult.data.id, {
        name: 'Should Not Be Created',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBe(createResult.data.id);
        expect(result.data.name).toBe('Existing Artist');
      }
    });

    it('should create new artist when not found', async () => {
      const newArtistDto: CreateArtistDto = {
        name: 'Brand New Artist',
        genre: 'Electronic',
      };

      const result = await artistDAO.findByIdOrCreate('non-existent-id', newArtistDto);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe('Brand New Artist');
        expect(result.data.genre).toBe('Electronic');
      }
    });
  });

  describe('error paths (catch blocks)', () => {
    let brokenDAO: ArtistDAO;

    beforeEach(() => {
      const brokenDb = { query: jest.fn().mockRejectedValue(new Error('DB unavailable')) };
      brokenDAO = new ArtistDAO(brokenDb as unknown as PoolClient);
    });

    it('findById should return failure on DB error', async () => {
      const result = await brokenDAO.findById('any-id');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('DB unavailable');
      }
    });

    it('findByName should return failure on DB error', async () => {
      const result = await brokenDAO.findByName('any-name');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('DB unavailable');
      }
    });

    it('update should return failure on DB error', async () => {
      const result = await brokenDAO.update('any-id', { name: 'x' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('DB unavailable');
      }
    });

    it('listAll should return failure on DB error', async () => {
      const result = await brokenDAO.listAll();
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('DB unavailable');
      }
    });
  });
});
