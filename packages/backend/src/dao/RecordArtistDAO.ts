import { PoolClient } from 'pg';
import pool from '../db';
import { Result, success, failure } from '../types/Result';
import { TechnicalError } from '../errors/TechnicalError';
import { Queryable } from './Queryable';
import { RecordArtistEntity } from '../entities/RecordArtistEntity';

export class RecordArtistDAO {
  private db: Queryable;

  constructor(client?: PoolClient) {
    this.db = client ?? pool;
  }
  /**
   * Add an artist to a record
   * @param recordId - Record ID
   * @param artistId - Artist ID
   */
  async addArtistToRecord(recordId: string, artistId: string): Promise<Result<RecordArtistEntity>> {
    try {
      const query = `
        INSERT INTO record_artists (record_id, artist_id)
        VALUES ($1, $2)
        ON CONFLICT (record_id, artist_id) DO NOTHING
      `;

      await this.db.query(query, [recordId, artistId]);
      return success({ recordId, artistId, createdAt: new Date() });
    } catch (error) {
      return failure(TechnicalError.from(error));
    }
  }

  /**
   * Remove an artist from a record
   * @param recordId - Record ID
   * @param artistId - Artist ID
   */
  async removeArtistFromRecord(recordId: string, artistId: string): Promise<Result<void>> {
    try {
      const query = `
        DELETE FROM record_artists
        WHERE record_id = $1 AND artist_id = $2
      `;

      await this.db.query(query, [recordId, artistId]);
      return success(undefined);
    } catch (error) {
      return failure(TechnicalError.from(error));
    }
  }

  /**
   * Get all artists for a record
   * @param recordId - Record ID
   * @returns Result with array of artist IDs
   */
  async getArtistIdsByRecordId(recordId: string): Promise<Result<string[]>> {
    try {
      const query = `
        SELECT ma.artist_id
        FROM record_artists ma
        WHERE ma.record_id = $1
      `;

      const result = await this.db.query<{ artist_id: string }>(query, [recordId]);

      return success(result.rows.map((row: { artist_id: string }) => row.artist_id));
    } catch (error) {
      return failure(TechnicalError.from(error));
    }
  }

  /**
   * Get all records for an artist
   * @param artistId - Artist ID
   * @returns Result with array of record IDs
   */
  async getRecordIdsByArtistId(artistId: string): Promise<Result<string[]>> {
    try {
      const query = `
        SELECT record_id
        FROM record_artists
        WHERE artist_id = $1
      `;

      const result = await this.db.query<{ record_id: string }>(query, [artistId]);

      return success(result.rows.map((row: { record_id: string }) => row.record_id));
    } catch (error) {
      return failure(TechnicalError.from(error));
    }
  }

  /**
   * Remove all artists from a record
   * @param recordId - Record ID
   */
  async removeAllArtistsFromRecord(recordId: string): Promise<Result<void>> {
    try {
      const query = `
        DELETE FROM record_artists
        WHERE record_id = $1
      `;

      await this.db.query(query, [recordId]);
      return success(undefined);
    } catch (error) {
      return failure(TechnicalError.from(error));
    }
  }
}
