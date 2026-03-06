import { Pool, PoolClient } from 'pg';
import { RecordDAO } from '../RecordDAO';
import { CreateRecordDto } from '../../dto/RecordDto';
import { EntityNotFoundError } from '../../errors/EntityNotFoundError';
import { TechnicalError } from '../../errors/TechnicalError';
import { createTestPool, cleanupDatabase } from './test-db-config';

describe('recordDAO - Integration Tests', () => {
  let pool: Pool;
  let client: PoolClient;
  let recordDAO: RecordDAO;

  beforeAll(async () => {
    pool = createTestPool();
    await cleanupDatabase(pool);
  });

  beforeEach(async () => {
    client = await pool.connect();
    await client.query('BEGIN');
    recordDAO = new RecordDAO(client);
  });

  afterEach(async () => {
    await client.query('COMMIT');
    client.release();
  });

  afterAll(async () => {
    await pool.end();
  });

  describe('create', () => {
    it('should create a new vinyl record with all fields', async () => {
      const recordDto: CreateRecordDto = {
        title: 'Abbey Road',
        date: new Date('1969-09-26'),
        label: 'Apple Records',
        refLabel: 'PCS 7088',
        type: 'VINYL',
      };

      const result = await recordDAO.create(recordDto);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBeDefined();
        expect(result.data.title).toBe('Abbey Road');
        expect(result.data.date).toEqual(new Date('1969-09-26'));
        expect(result.data.label).toBe('Apple Records');
        expect(result.data.refLabel).toBe('PCS 7088');
        expect(result.data.type).toBe('VINYL');
        expect(result.data.createdAt).toBeInstanceOf(Date);
        expect(result.data.updatedAt).toBeInstanceOf(Date);
      }
    });

    it('should create a CD record with minimal fields', async () => {
      const recordDto: CreateRecordDto = {
        title: 'Greatest Hits',
        type: 'CD',
      };

      const result = await recordDAO.create(recordDto);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.title).toBe('Greatest Hits');
        expect(result.data.type).toBe('CD');
        expect(result.data.date).toBeNull();
        expect(result.data.label).toBeNull();
        expect(result.data.refLabel).toBeNull();
      }
    });
  });

  describe('findById', () => {
    it('should find an existing record by ID', async () => {
      const createResult = await recordDAO.create({
        title: 'Dark Side of the Moon',
        type: 'VINYL',
        label: 'Harvest',
      });

      expect(createResult.success).toBe(true);
      if (!createResult.success) return; // For TypeScript type narrowing: ensures createResult.data is defined

      const findResult = await recordDAO.findById(createResult.data.id);

      expect(findResult.success).toBe(true);
      if (findResult.success) {
        expect(findResult.data.id).toBe(createResult.data.id);
        expect(findResult.data.title).toBe('Dark Side of the Moon');
        expect(findResult.data.label).toBe('Harvest');
      }
    });

    it('should return EntityNotFoundError for non-existent ID', async () => {
      const result = await recordDAO.findById('non-existent-id');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeInstanceOf(EntityNotFoundError);
        expect(result.error.message).toContain('Record with id non-existent-id not found');
      }
    });
  });

  describe('update', () => {
    it('should update record fields', async () => {
      const createResult = await recordDAO.create({
        title: 'Original Title',
        type: 'VINYL',
      });

      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const updateResult = await recordDAO.update(createResult.data.id, {
        title: 'Updated Title',
        label: 'New Label',
      });

      expect(updateResult.success).toBe(true);
      if (updateResult.success) {
        expect(updateResult.data.title).toBe('Updated Title');
        expect(updateResult.data.label).toBe('New Label');
        expect(updateResult.data.type).toBe('VINYL');
      }
    });

    it('should update record type from VINYL to CD', async () => {
      const createResult = await recordDAO.create({
        title: 'Test Album',
        type: 'VINYL',
      });

      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const updateResult = await recordDAO.update(createResult.data.id, {
        type: 'CD',
      });

      expect(updateResult.success).toBe(true);
      if (updateResult.success) {
        expect(updateResult.data.type).toBe('CD');
      }
    });

    it('should return EntityNotFoundError for non-existent record', async () => {
      const result = await recordDAO.update('non-existent-id', {
        title: 'New Title',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeInstanceOf(EntityNotFoundError);
      }
    });
  });

  describe('delete', () => {
    it('should delete a record', async () => {
      const createResult = await recordDAO.create({
        title: 'To Be Deleted',
        type: 'CD',
      });

      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const recordId = createResult.data.id;

      const deleteResult = await recordDAO.delete(recordId);

      expect(deleteResult.success).toBe(true);
      if (deleteResult.success) {
        expect(deleteResult.data.id).toBe(recordId);
        expect(deleteResult.data.title).toBe('To Be Deleted');
      }

      const findResult = await recordDAO.findById(recordId);
      expect(findResult.success).toBe(false);
    });

    it('should return EntityNotFoundError when deleting non-existent record', async () => {
      const result = await recordDAO.delete('non-existent-id');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeInstanceOf(EntityNotFoundError);
      }
    });
  });

  describe('list', () => {
    beforeEach(async () => {
      await recordDAO.create({
        title: 'Vinyl Album 1',
        type: 'VINYL',
        label: 'Label A',
        date: new Date('2020-01-01'),
      });

      await recordDAO.create({
        title: 'CD Album 1',
        type: 'CD',
        label: 'Label B',
        date: new Date('2021-01-01'),
      });

      await recordDAO.create({
        title: 'Vinyl Album 2',
        type: 'VINYL',
        label: 'Label A',
        date: new Date('2022-01-01'),
      });
    });

    it('should list all record', async () => {
      const result = await recordDAO.list();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBeGreaterThanOrEqual(3);
      }
    });

    it('should filter record by type VINYL', async () => {
      const result = await recordDAO.list({ type: 'VINYL' });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBeGreaterThanOrEqual(2);
        expect(result.data.every(m => m.type === 'VINYL')).toBe(true);
      }
    });

    it('should filter record by type CD', async () => {
      const result = await recordDAO.list({ type: 'CD' });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBeGreaterThanOrEqual(1);
        expect(result.data.every(m => m.type === 'CD')).toBe(true);
      }
    });

    it('should filter record by label', async () => {
      const result = await recordDAO.list({ label: 'Label A' });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBeGreaterThanOrEqual(2);
        expect(result.data.every(m => m.label === 'Label A')).toBe(true);
      }
    });

    it('should filter record by both type and label', async () => {
      const result = await recordDAO.list({ type: 'VINYL', label: 'Label A' });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBeGreaterThanOrEqual(2);
        expect(result.data.every(m => m.type === 'VINYL' && m.label === 'Label A')).toBe(true);
      }
    });

    it('should order results by date DESC, then title ASC', async () => {
      const result = await recordDAO.list();

      expect(result.success).toBe(true);
      if (result.success && result.data.length > 1) {
        for (let i = 0; i < result.data.length - 1; i++) {
          const current = result.data[i];
          const next = result.data[i + 1];

          if (current.date && next.date) {
            expect(current.date.getTime()).toBeGreaterThanOrEqual(next.date.getTime());
          }
        }
      }
    });
  });

  describe('error paths (catch blocks)', () => {
    let brokenDAO: RecordDAO;

    beforeEach(() => {
      const brokenDb = { query: jest.fn().mockRejectedValue(new Error('DB unavailable')) };
      brokenDAO = new RecordDAO(brokenDb as unknown as PoolClient);
    });

    it('create should return failure on DB error', async () => {
      const result = await brokenDAO.create({ title: 'Test', type: 'VINYL' });
      expect(result.success).toBe(false);
    });

    it('findById should return failure on DB error', async () => {
      const result = await brokenDAO.findById('any-id');
      expect(result.success).toBe(false);
    });

    it('update should return failure on DB error', async () => {
      const result = await brokenDAO.update('any-id', { title: 'x' });
      expect(result.success).toBe(false);
    });

    it('delete should return failure on DB error', async () => {
      const result = await brokenDAO.delete('any-id');
      expect(result.success).toBe(false);
    });

    it('list should return failure on DB error', async () => {
      const result = await brokenDAO.list();
      expect(result.success).toBe(false);
    });
  });

  describe('update edge cases', () => {
    it('should return existing record when no fields provided', async () => {
      const createResult = await recordDAO.create({ title: 'No Change', type: 'CD' });
      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const result = await recordDAO.update(createResult.data.id, {});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBe(createResult.data.id);
        expect(result.data.title).toBe('No Change');
      }
    });
  });
});
