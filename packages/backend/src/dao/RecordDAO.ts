import { PoolClient } from 'pg';
import pool from '../db';
import { v4 as uuidv4 } from 'uuid';
import { CreateRecordDto, UpdateRecordDto } from '../dto/RecordDto';
import { RecordEntity } from '../entities/RecordEntity';
import { Result, success, failure } from '../types/Result';
import { EntityNotFoundError } from '../errors/EntityNotFoundError';
import { TechnicalError } from '../errors/TechnicalError';
import { Queryable } from './Queryable';

export class RecordDAO {
  private db: Queryable;

  constructor(client?: PoolClient) {
    this.db = client ?? pool;
  }
  /**
   * Create a new record
   * @param record - record data
   * @returns Result with the created record
   */
  async create(record: CreateRecordDto): Promise<Result<RecordEntity>> {
    try {
      const id = uuidv4();
      const query = `
        INSERT INTO records (id, title, date, label, ref_label, record_type)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, title, date, label, ref_label as "refLabel", 
                  record_type as type, created_at as "createdAt", updated_at as "updatedAt"
      `;
      
      const values = [
        id,
        record.title,
        record.date || null,
        record.label || null,
        record.refLabel || null,
        record.type,
      ];
      
      const result = await this.db.query(query, values);
      
      return success(result.rows[0]);
    } catch (error) {
      return failure(TechnicalError.from(error));
    }
  }

  /**
   * Find a media by ID
   * @param id - Media ID
   * @returns Result with the media or failure if not found
   */
  async findById(id: string): Promise<Result<RecordEntity>> {
    try {
      const query = `
        SELECT id, title, date, label, ref_label as "refLabel", 
               record_type as type, created_at as "createdAt", updated_at as "updatedAt"
        FROM records
        WHERE id = $1
      `;
      
      const result = await this.db.query(query, [id]);
      
      if (result.rows.length === 0) {
        return failure(new EntityNotFoundError('Record', id));
      }
      
      return success(result.rows[0]);
    } catch (error) {
      return failure(TechnicalError.from(error));
    }
  }

  /**
   * Update a record
   * @param id - Record ID
   * @param record - Updated record data
   * @returns Result with the updated record
   */
  async update(id: string, record: UpdateRecordDto): Promise<Result<RecordEntity>> {
    try {
      const updates: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (record.title !== undefined) {
        updates.push(`title = $${paramCount}`);
        values.push(record.title);
        paramCount++;
      }

      if (record.date !== undefined) {
        updates.push(`date = $${paramCount}`);
        values.push(record.date);
        paramCount++;
      }

      if (record.label !== undefined) {
        updates.push(`label = $${paramCount}`);
        values.push(record.label);
        paramCount++;
      }

      if (record.refLabel !== undefined) {
        updates.push(`ref_label = $${paramCount}`);
        values.push(record.refLabel);
        paramCount++;
      }

      if (record.type !== undefined) {
        updates.push(`record_type = $${paramCount}`);
        values.push(record.type);
        paramCount++;
      }

      if (updates.length === 0) {
        // Nothing to update, return the existing record
        return this.findById(id);
      }

      values.push(id);
      const query = `
        UPDATE records
        SET ${updates.join(', ')}
        WHERE id = $${paramCount}
        RETURNING id, title, date, label, ref_label as "refLabel", 
                  record_type as type, created_at as "createdAt", updated_at as "updatedAt"
      `;

      const result = await this.db.query(query, values);

      if (result.rows.length === 0) {
        return failure(new EntityNotFoundError('Record', id));
      }

      return success(result.rows[0]);
    } catch (error) {
      return failure(TechnicalError.from(error));
    }
  }

  /**
   * Delete a record
   * @param id - Record ID
   * @returns Result with the deleted record
   */
  async delete(id: string): Promise<Result<RecordEntity>> {
    try {
      const query = `
        DELETE FROM records
        WHERE id = $1
        RETURNING id, title, date, label, ref_label as "refLabel", 
                  record_type as type, created_at as "createdAt", updated_at as "updatedAt"
      `;
      
      const result = await this.db.query(query, [id]);
      
      if (result.rows.length === 0) {
        return failure(new EntityNotFoundError('Media', id));
      }
      
      return success(result.rows[0]);
    } catch (error) {
      return failure(TechnicalError.from(error));
    }
  }

  /**
   * List media with optional filters
   * @param filters - Optional filters (type, label)
   * @returns Result with array of media
   */
  async list(
    filters?: {
      type?: string;
      label?: string;
    }
  ): Promise<Result<RecordEntity[]>> {
    try {
      let query = `
        SELECT DISTINCT r.id, r.title, r.date, r.label, r.ref_label as "refLabel", 
               r.record_type as type, r.created_at as "createdAt", r.updated_at as "updatedAt"
        FROM records r
      `;
      
      const conditions: string[] = [];
      const values: any[] = [];
      let paramCount = 1;
      
      if (filters?.type) {
        conditions.push(`r.record_type = $${paramCount}`);
        values.push(filters.type);
        paramCount++;
      }
      
      if (filters?.label) {
        conditions.push(`r.label ILIKE $${paramCount}`);
        values.push(`%${filters.label}%`);
        paramCount++;
      }
      
      if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
      }
      
      query += ' ORDER BY r.date DESC NULLS LAST, r.title ASC';
      
      const result = await this.db.query(query, values);
      
      return success(result.rows);
    } catch (error) {
      return failure(TechnicalError.from(error));
    }
  }
}
