import { Pool } from 'pg';
import { RecordsService } from '../RecordsService';
import { ArtistDAO } from '../../dao/ArtistDAO';
import { RecordDAO } from '../../dao/RecordDAO';
import { failure } from '../../types/Result';
import { TechnicalError } from '../../errors/TechnicalError';
import { createTestPool, cleanupDatabase } from '../../dao/__tests__/test-db-config';

describe('RecordsService - Integration Tests', () => {
  let pool: Pool;
  let service: RecordsService;
  let artistDAO: ArtistDAO;

  beforeAll(async () => {
    pool = createTestPool();
  });

  beforeEach(async () => {
    await cleanupDatabase(pool);
    service = new RecordsService();
    artistDAO = new ArtistDAO();
  });

  afterAll(async () => {
    await pool.end();
  });

  // ─── addRecord ────────────────────────────────────────────────────────────

  describe('addRecord', () => {
    it('should create a record with no artists', async () => {
      const result = await service.addRecord({ title: 'Abbey Road', type: 'VINYL' });

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.id).toBeDefined();
      expect(result.data.title).toBe('Abbey Road');
      expect(result.data.type).toBe('VINYL');
      expect(result.data.artists).toEqual([]);
    });

    it('should create a record with artists', async () => {
      const artistResult = await artistDAO.create({ name: 'The Beatles' });
      expect(artistResult.success).toBe(true);
      if (!artistResult.success) return;

      const result = await service.addRecord({
        title: 'Abbey Road',
        type: 'VINYL',
        artistIds: [artistResult.data.id],
      });

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.artists).toHaveLength(1);
      expect(result.data.artists![0].name).toBe('The Beatles');
    });

    it('should create a record with optional fields', async () => {
      const result = await service.addRecord({
        title: 'Dark Side of the Moon',
        type: 'VINYL',
        label: 'Harvest',
        refLabel: 'SHVL 804',
        date: new Date('1973-03-01T00:00:00.000Z'),
      });

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.label).toBe('Harvest');
      expect(result.data.refLabel).toBe('SHVL 804');
      expect(result.data.date).toEqual(new Date('1973-03-01T00:00:00.000Z'));
    });

    it('should fail when a provided artistId does not exist', async () => {
      const result = await service.addRecord({
        title: 'Abbey Road',
        type: 'VINYL',
        artistIds: ['00000000-0000-0000-0000-000000000000'],
      });

      expect(result.success).toBe(false);
    });
  });

  // ─── getRecordById ────────────────────────────────────────────────────────

  describe('getRecordById', () => {
    it('should return a record with its artists', async () => {
      const artistResult = await artistDAO.create({ name: 'Pink Floyd' });
      expect(artistResult.success).toBe(true);
      if (!artistResult.success) return;

      const addResult = await service.addRecord({
        title: 'The Wall',
        type: 'VINYL',
        artistIds: [artistResult.data.id],
      });
      expect(addResult.success).toBe(true);
      if (!addResult.success) return;

      const result = await service.getRecordById(addResult.data.id);

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.id).toBe(addResult.data.id);
      expect(result.data.title).toBe('The Wall');
      expect(result.data.artists).toHaveLength(1);
      expect(result.data.artists![0].name).toBe('Pink Floyd');
    });

    it('should fail for a non-existent ID', async () => {
      const result = await service.getRecordById('00000000-0000-0000-0000-000000000000');

      expect(result.success).toBe(false);
    });
  });

  // ─── listRecords ──────────────────────────────────────────────────────────

  describe('listRecords', () => {
    it('should list all records', async () => {
      await service.addRecord({ title: 'Album 1', type: 'VINYL' });
      await service.addRecord({ title: 'Album 2', type: 'CD' });

      const result = await service.listRecords();

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.length).toBeGreaterThanOrEqual(2);
    });

    it('should filter by type', async () => {
      await service.addRecord({ title: 'Vinyl Album', type: 'VINYL' });
      await service.addRecord({ title: 'CD Album', type: 'CD' });

      const result = await service.listRecords({ type: 'VINYL' });

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.every(r => r.type === 'VINYL')).toBe(true);
    });

    it('should filter by label', async () => {
      await service.addRecord({ title: 'Album 1', type: 'VINYL', label: 'EMI' });
      await service.addRecord({ title: 'Album 2', type: 'CD', label: 'Columbia' });

      const result = await service.listRecords({ label: 'EMI' });

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.every(r => r.label === 'EMI')).toBe(true);
    });

    it('should filter by artist name', async () => {
      const artistResult = await artistDAO.create({ name: 'Radiohead' });
      expect(artistResult.success).toBe(true);
      if (!artistResult.success) return;

      await service.addRecord({ title: 'OK Computer', type: 'VINYL', artistIds: [artistResult.data.id] });
      await service.addRecord({ title: 'Unrelated', type: 'CD' });

      const result = await service.listRecords({ artist: 'Radiohead' });

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data).toHaveLength(1);
      expect(result.data[0].title).toBe('OK Computer');
    });

    it('should return empty array when artist filter matches no records', async () => {
      const result = await service.listRecords({ artist: 'Nonexistent Artist' });

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data).toEqual([]);
    });
  });

  // ─── updateRecord ─────────────────────────────────────────────────────────

  describe('updateRecord', () => {
    it('should update record fields', async () => {
      const addResult = await service.addRecord({ title: 'Old Title', type: 'CD' });
      expect(addResult.success).toBe(true);
      if (!addResult.success) return;

      const result = await service.updateRecord(addResult.data.id, { title: 'New Title', label: 'EMI' });

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.title).toBe('New Title');
      expect(result.data.label).toBe('EMI');
    });

    it('should replace artists when artistIds provided', async () => {
      const artist1 = await artistDAO.create({ name: 'Artist 1' });
      const artist2 = await artistDAO.create({ name: 'Artist 2' });
      expect(artist1.success && artist2.success).toBe(true);
      if (!artist1.success || !artist2.success) return;

      const addResult = await service.addRecord({
        title: 'My Album',
        type: 'VINYL',
        artistIds: [artist1.data.id],
      });
      expect(addResult.success).toBe(true);
      if (!addResult.success) return;

      const result = await service.updateRecord(addResult.data.id, {
        artistIds: [artist2.data.id],
      });

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.artists).toHaveLength(1);
      expect(result.data.artists![0].name).toBe('Artist 2');
    });

    it('should clear all artists when empty artistIds provided', async () => {
      const artistResult = await artistDAO.create({ name: 'Solo Artist' });
      expect(artistResult.success).toBe(true);
      if (!artistResult.success) return;

      const addResult = await service.addRecord({
        title: 'Solo Album',
        type: 'CD',
        artistIds: [artistResult.data.id],
      });
      expect(addResult.success).toBe(true);
      if (!addResult.success) return;

      const result = await service.updateRecord(addResult.data.id, { artistIds: [] });

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.artists).toEqual([]);
    });

    it('should fail for a non-existent ID', async () => {
      const result = await service.updateRecord('00000000-0000-0000-0000-000000000000', { title: 'X' });

      expect(result.success).toBe(false);
    });
  });

  // ─── deleteRecord / removeRecord ──────────────────────────────────────────

  describe('deleteRecord', () => {
    it('should delete a record and return it', async () => {
      const addResult = await service.addRecord({ title: 'To Delete', type: 'CD' });
      expect(addResult.success).toBe(true);
      if (!addResult.success) return;

      const deleteResult = await service.deleteRecord(addResult.data.id);

      expect(deleteResult.success).toBe(true);
      if (!deleteResult.success) return;
      expect(deleteResult.data.id).toBe(addResult.data.id);

      const findResult = await service.getRecordById(addResult.data.id);
      expect(findResult.success).toBe(false);
    });

    it('should fail when deleting a non-existent record', async () => {
      const result = await service.deleteRecord('00000000-0000-0000-0000-000000000000');

      expect(result.success).toBe(false);
    });
  });

  describe('removeRecord', () => {
    it('should behave identically to deleteRecord', async () => {
      const addResult = await service.addRecord({ title: 'To Remove', type: 'VINYL' });
      expect(addResult.success).toBe(true);
      if (!addResult.success) return;

      const removeResult = await service.removeRecord(addResult.data.id);
      expect(removeResult.success).toBe(true);

      const findResult = await service.getRecordById(addResult.data.id);
      expect(findResult.success).toBe(false);
    });
  });

  // ─── error paths ───────────────────────────────────────────────────────────

  describe('error paths', () => {
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('addRecord should return failure when record creation fails', async () => {
      jest.spyOn(RecordDAO.prototype, 'create').mockResolvedValueOnce(
        failure(new TechnicalError(new Error('DB error')))
      );
      const result = await service.addRecord({ title: 'Test', type: 'VINYL' });
      expect(result.success).toBe(false);
    });

    it('updateRecord should return failure when a new artistId does not exist', async () => {
      const addResult = await service.addRecord({ title: 'Album', type: 'VINYL' });
      expect(addResult.success).toBe(true);
      if (!addResult.success) return;

      const result = await service.updateRecord(addResult.data.id, {
        artistIds: ['00000000-0000-0000-0000-000000000000'],
      });

      expect(result.success).toBe(false);
    });

    it('deleteRecord should return failure when DAO delete fails', async () => {
      const addResult = await service.addRecord({ title: 'To Fail Delete', type: 'CD' });
      expect(addResult.success).toBe(true);
      if (!addResult.success) return;

      jest.spyOn(RecordDAO.prototype, 'delete').mockResolvedValueOnce(
        failure(new TechnicalError(new Error('delete failed')))
      );

      const result = await service.deleteRecord(addResult.data.id);
      expect(result.success).toBe(false);
    });

    it('listRecords should return empty array when findByName fails', async () => {
      jest.spyOn(ArtistDAO.prototype, 'findByName').mockResolvedValueOnce(
        failure(new TechnicalError(new Error('DB error')))
      );
      const result = await service.listRecords({ artist: 'Any Artist' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual([]);
      }
    });

    it('_attachArtists skips artists when findById fails', async () => {
      const artistResult = await new ArtistDAO().create({ name: 'Ghost Artist' });
      expect(artistResult.success).toBe(true);
      if (!artistResult.success) return;

      const addResult = await service.addRecord({
        title: 'Ghost Album',
        type: 'VINYL',
        artistIds: [artistResult.data.id],
      });
      expect(addResult.success).toBe(true);
      if (!addResult.success) return;

      // Make findById fail for the artist so _attachArtists skips it
      jest.spyOn(ArtistDAO.prototype, 'findById').mockResolvedValueOnce(
        failure(new TechnicalError(new Error('artist gone')))
      );

      const result = await service.getRecordById(addResult.data.id);
      expect(result.success).toBe(true);
      if (result.success) {
        // Artist was skipped due to findById failure
        expect(result.data.artists).toEqual([]);
      }
    });
  });
});
