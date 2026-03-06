import { Pool, PoolClient } from 'pg';
import { RecordArtistDAO } from '../RecordArtistDAO';
import { ArtistDAO } from '../ArtistDAO';
import { RecordDAO } from '../RecordDAO';
import { createTestPool, cleanupDatabase } from './test-db-config';

describe('RecordArtistDAO - Integration Tests', () => {
  let pool: Pool;
  let client: PoolClient;
  let recordArtistDAO: RecordArtistDAO;
  let artistDAO: ArtistDAO;
  let recordDAO: RecordDAO;

  beforeAll(async () => {
    pool = createTestPool();
    await cleanupDatabase(pool);
  });

  beforeEach(async () => {
    client = await pool.connect();
    await client.query('BEGIN');
    recordArtistDAO = new RecordArtistDAO(client);
    artistDAO = new ArtistDAO(client);
    recordDAO = new RecordDAO(client);
  });

  afterEach(async () => {
    await client.query('COMMIT');
    client.release();
  });

  afterAll(async () => {
    await pool.end();
  });

  describe('addArtistToRecord', () => {
    it('should add an artist to a record', async () => {
      const artistResult = await artistDAO.create({ name: 'The Beatles' });
      const recordResult = await recordDAO.create({ title: 'Abbey Road', type: 'VINYL' });

      expect(artistResult.success && recordResult.success).toBe(true);
      if (!artistResult.success || !recordResult.success) return;

      const addResult = await recordArtistDAO.addArtistToRecord(
        recordResult.data.id,
        artistResult.data.id
      );

      expect(addResult.success).toBe(true);

      const artistsResult = await recordArtistDAO.getArtistIdsByRecordId(recordResult.data.id);
      expect(artistsResult.success).toBe(true);
      if (artistsResult.success) {
        expect(artistsResult.data).toContain(artistResult.data.id);
      }
    });

    it('should handle duplicate artist-record relationship (idempotent)', async () => {
      const artistResult = await artistDAO.create({ name: 'Pink Floyd' });
      const recordResult = await recordDAO.create({ title: 'Dark Side', type: 'VINYL' });

      expect(artistResult.success && recordResult.success).toBe(true);
      if (!artistResult.success || !recordResult.success) return;

      const result1 = await recordArtistDAO.addArtistToRecord(
        recordResult.data.id,
        artistResult.data.id
      );
      const result2 = await recordArtistDAO.addArtistToRecord(
        recordResult.data.id,
        artistResult.data.id
      );

      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);

      const artistsResult = await recordArtistDAO.getArtistIdsByRecordId(recordResult.data.id);
      if (artistsResult.success) {
        expect(artistsResult.data.length).toBe(1);
      }
    });

    it('should add multiple artists to same record', async () => {
      const artist1 = await artistDAO.create({ name: 'Artist 1' });
      const artist2 = await artistDAO.create({ name: 'Artist 2' });
      const artist3 = await artistDAO.create({ name: 'Artist 3' });
      const record = await recordDAO.create({ title: 'Collaboration', type: 'CD' });

      expect(artist1.success && artist2.success && artist3.success && record.success).toBe(true);
      if (!artist1.success || !artist2.success || !artist3.success || !record.success) return;

      await recordArtistDAO.addArtistToRecord(record.data.id, artist1.data.id);
      await recordArtistDAO.addArtistToRecord(record.data.id, artist2.data.id);
      await recordArtistDAO.addArtistToRecord(record.data.id, artist3.data.id);

      const artistsResult = await recordArtistDAO.getArtistIdsByRecordId(record.data.id);
      expect(artistsResult.success).toBe(true);
      if (artistsResult.success) {
        expect(artistsResult.data.length).toBe(3);
      }
    });
  });

  describe('removeArtistFromRecord', () => {
    it('should remove an artist from a record', async () => {
      const artistResult = await artistDAO.create({ name: 'David Bowie' });
      const recordResult = await recordDAO.create({ title: 'Ziggy Stardust', type: 'VINYL' });

      expect(artistResult.success && recordResult.success).toBe(true);
      if (!artistResult.success || !recordResult.success) return;

      await recordArtistDAO.addArtistToRecord(recordResult.data.id, artistResult.data.id);

      const removeResult = await recordArtistDAO.removeArtistFromRecord(
        recordResult.data.id,
        artistResult.data.id
      );

      expect(removeResult.success).toBe(true);

      const artistsResult = await recordArtistDAO.getArtistIdsByRecordId(recordResult.data.id);
      if (artistsResult.success) {
        expect(artistsResult.data).not.toContain(artistResult.data.id);
      }
    });

    it('should handle removing non-existent relationship gracefully', async () => {
      const artistResult = await artistDAO.create({ name: 'Artist' });
      const recordResult = await recordDAO.create({ title: 'Record', type: 'CD' });

      expect(artistResult.success && recordResult.success).toBe(true);
      if (!artistResult.success || !recordResult.success) return;

      const result = await recordArtistDAO.removeArtistFromRecord(
        recordResult.data.id,
        artistResult.data.id
      );

      expect(result.success).toBe(true);
    });
  });

  describe('getArtistIdsByRecordId', () => {
    it('should get all artist IDs for a record', async () => {
      const artist1 = await artistDAO.create({ name: 'Lennon' });
      const artist2 = await artistDAO.create({ name: 'McCartney' });
      const record = await recordDAO.create({ title: 'Let It Be', type: 'VINYL' });

      expect(artist1.success && artist2.success && record.success).toBe(true);
      if (!artist1.success || !artist2.success || !record.success) return;

      await recordArtistDAO.addArtistToRecord(record.data.id, artist1.data.id);
      await recordArtistDAO.addArtistToRecord(record.data.id, artist2.data.id);

      const result = await recordArtistDAO.getArtistIdsByRecordId(record.data.id);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(2);
        expect(result.data).toContain(artist1.data.id);
        expect(result.data).toContain(artist2.data.id);
      }
    });

    it('should return empty array for record with no artists', async () => {
      const record = await recordDAO.create({ title: 'No Artists', type: 'CD' });

      expect(record.success).toBe(true);
      if (!record.success) return;

      const result = await recordArtistDAO.getArtistIdsByRecordId(record.data.id);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual([]);
      }
    });
  });

  describe('getRecordIdsByArtistId', () => {
    it('should get all record IDs for an artist', async () => {
      const artist = await artistDAO.create({ name: 'Mozart' });
      const record1 = await recordDAO.create({ title: 'Symphony No. 40', type: 'CD' });
      const record2 = await recordDAO.create({ title: 'Requiem', type: 'VINYL' });

      expect(artist.success && record1.success && record2.success).toBe(true);
      if (!artist.success || !record1.success || !record2.success) return;

      await recordArtistDAO.addArtistToRecord(record1.data.id, artist.data.id);
      await recordArtistDAO.addArtistToRecord(record2.data.id, artist.data.id);

      const result = await recordArtistDAO.getRecordIdsByArtistId(artist.data.id);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(2);
        expect(result.data).toContain(record1.data.id);
        expect(result.data).toContain(record2.data.id);
      }
    });

    it('should return empty array for artist with no records', async () => {
      const artist = await artistDAO.create({ name: 'Unknown Artist' });

      expect(artist.success).toBe(true);
      if (!artist.success) return;

      const result = await recordArtistDAO.getRecordIdsByArtistId(artist.data.id);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual([]);
      }
    });
  });

  describe('removeAllArtistsFromRecord', () => {
    it('should remove all artists from a record', async () => {
      const artist1 = await artistDAO.create({ name: 'Artist 1' });
      const artist2 = await artistDAO.create({ name: 'Artist 2' });
      const artist3 = await artistDAO.create({ name: 'Artist 3' });
      const record = await recordDAO.create({ title: 'Multi Artist Album', type: 'VINYL' });

      expect(artist1.success && artist2.success && artist3.success && record.success).toBe(true);
      if (!artist1.success || !artist2.success || !artist3.success || !record.success) return;

      await recordArtistDAO.addArtistToRecord(record.data.id, artist1.data.id);
      await recordArtistDAO.addArtistToRecord(record.data.id, artist2.data.id);
      await recordArtistDAO.addArtistToRecord(record.data.id, artist3.data.id);

      const removeResult = await recordArtistDAO.removeAllArtistsFromRecord(record.data.id);

      expect(removeResult.success).toBe(true);

      const artistsResult = await recordArtistDAO.getArtistIdsByRecordId(record.data.id);
      if (artistsResult.success) {
        expect(artistsResult.data).toEqual([]);
      }
    });

    it('should handle removing from record with no artists gracefully', async () => {
      const record = await recordDAO.create({ title: 'Empty', type: 'CD' });

      expect(record.success).toBe(true);
      if (!record.success) return;

      const result = await recordArtistDAO.removeAllArtistsFromRecord(record.data.id);

      expect(result.success).toBe(true);
    });
  });

  describe('CASCADE DELETE behavior', () => {
    it('should cascade delete record_artists when artist is deleted', async () => {
      const artist = await artistDAO.create({ name: 'To Delete Artist' });
      const record = await recordDAO.create({ title: 'Album', type: 'VINYL' });

      expect(artist.success && record.success).toBe(true);
      if (!artist.success || !record.success) return;

      await recordArtistDAO.addArtistToRecord(record.data.id, artist.data.id);

      await artistDAO.delete(artist.data.id);

      const artistsResult = await recordArtistDAO.getArtistIdsByRecordId(record.data.id);
      if (artistsResult.success) {
        expect(artistsResult.data).toEqual([]);
      }
    });

    it('should cascade delete record_artists when record is deleted', async () => {
      const artist = await artistDAO.create({ name: 'Artist' });
      const record = await recordDAO.create({ title: 'To Delete Record', type: 'CD' });

      expect(artist.success && record.success).toBe(true);
      if (!artist.success || !record.success) return;

      await recordArtistDAO.addArtistToRecord(record.data.id, artist.data.id);

      await recordDAO.delete(record.data.id);

      const recordResult = await recordArtistDAO.getRecordIdsByArtistId(artist.data.id);
      if (recordResult.success) {
        expect(recordResult.data).toEqual([]);
      }
    });
  });

  describe('error paths (catch blocks)', () => {
    let brokenDAO: RecordArtistDAO;

    beforeEach(() => {
      const brokenDb = { query: jest.fn().mockRejectedValue(new Error('DB unavailable')) };
      brokenDAO = new RecordArtistDAO(brokenDb as unknown as PoolClient);
    });

    it('addArtistToRecord should return failure on DB error', async () => {
      const result = await brokenDAO.addArtistToRecord('rec-id', 'art-id');
      expect(result.success).toBe(false);
    });

    it('removeArtistFromRecord should return failure on DB error', async () => {
      const result = await brokenDAO.removeArtistFromRecord('rec-id', 'art-id');
      expect(result.success).toBe(false);
    });

    it('getArtistIdsByRecordId should return failure on DB error', async () => {
      const result = await brokenDAO.getArtistIdsByRecordId('rec-id');
      expect(result.success).toBe(false);
    });

    it('getRecordIdsByArtistId should return failure on DB error', async () => {
      const result = await brokenDAO.getRecordIdsByArtistId('art-id');
      expect(result.success).toBe(false);
    });

    it('removeAllArtistsFromRecord should return failure on DB error', async () => {
      const result = await brokenDAO.removeAllArtistsFromRecord('rec-id');
      expect(result.success).toBe(false);
    });
  });
});
