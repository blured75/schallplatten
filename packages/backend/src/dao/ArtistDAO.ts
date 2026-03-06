import { PoolClient } from 'pg';
import pool from '../db';
import { v4 as uuidv4 } from 'uuid';
import { CreateArtistDto } from '../dto/ArtistDto';
import { ArtistEntity } from '../entities/ArtistEntity';
import { Result, success, failure } from '../types/Result';
import { EntityNotFoundError } from '../errors/EntityNotFoundError';
import { TechnicalError } from '../errors/TechnicalError';
import { Queryable } from './Queryable';

export class ArtistDAO {

  private db: Queryable;

  // For testing purposes, allow passing a client. In production, use the default pool.
  constructor(client?: PoolClient) {
    this.db = client ?? pool;
  }
  
  /**
   * Create a new artist
   * @param artist - Artist data
   * @returns Result with the created artist record
   */
  async create(artist: CreateArtistDto): Promise<Result<ArtistEntity>> {
    try {
      const id = uuidv4();
      const query = `
        INSERT INTO artists (id, name, birth_date, genre)
        VALUES ($1, $2, $3, $4)
        RETURNING id, name, birth_date as "birthDate", genre, 
                  created_at as "createdAt", updated_at as "updatedAt"
      `;
      
      const values = [id, artist.name, artist.birthDate || null, artist.genre || null];
      const result = await this.db.query(query, values);
      
      return success(result.rows[0]);
    } catch (error) {
      return failure(TechnicalError.from(error));
    }
  }

  /**
   * Find an artist by ID
   * @param id - Artist ID
   * @returns Result with the artist record or failure if not found
   */
  async findById(id: string): Promise<Result<ArtistEntity>> {
    try {
      const query = `
        SELECT id, name, birth_date as "birthDate", genre,
               created_at as "createdAt", updated_at as "updatedAt"
        FROM artists
        WHERE id = $1
      `;
      
      const result = await this.db.query(query, [id]);
      
      if (result.rows.length === 0) {
        return failure(new EntityNotFoundError('Artist', id));
      }
      
      return success(result.rows[0]);
    } catch (error) {
      return failure(TechnicalError.from(error));
    }
  }

  /**
   * Find an artist by name (there may be multiple artists with the same name)
   * @param name - Artist name
   * @returns Result with artist records or failure if not found
   */
  async findByName(name: string): Promise<Result<ArtistEntity[]>> {
    try {
      const query = `
        SELECT id, name, birth_date as "birthDate", genre,
               created_at as "createdAt", updated_at as "updatedAt"
        FROM artists
        WHERE name ILIKE $1
      `;
      
      const result = await this.db.query(query, [`%${name}%`]);
      
      if (result.rows.length === 0) {
        return failure(new EntityNotFoundError('Artist', name));
      }
      
      return success(result.rows);
    } catch (error) {
      return failure(TechnicalError.from(error));
    }
  }

  async findByIdOrCreate(id: string, artist: CreateArtistDto): Promise<Result<ArtistEntity>> {
    const existing = await this.findById(id);
    
    if (existing.success) {
      return existing;
    }
    
    return await this.create(artist);
  }

  /**
   * Update an artist
   * @param id - Artist ID
   * @param artist - Updated artist data
   * @returns Result with the updated artist record
   */
  async update(id: string, artist: Partial<CreateArtistDto>): Promise<Result<ArtistEntity>> {
    try {
      const updates: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (artist.name !== undefined) {
        updates.push(`name = $${paramCount}`);
        values.push(artist.name);
        paramCount++;
      }

      if (artist.birthDate !== undefined) {
        updates.push(`birth_date = $${paramCount}`);
        values.push(artist.birthDate);
        paramCount++;
      }

      if (artist.genre !== undefined) {
        updates.push(`genre = $${paramCount}`);
        values.push(artist.genre);
        paramCount++;
      }

      if (updates.length === 0) {
        return failure(new TechnicalError(new Error('No fields to update')));
      }

      values.push(id);
      const query = `
        UPDATE artists
        SET ${updates.join(', ')}
        WHERE id = $${paramCount}
        RETURNING id, name, birth_date as "birthDate", genre,
                  created_at as "createdAt", updated_at as "updatedAt"
      `;

      const result = await this.db.query(query, values);

      if (result.rows.length === 0) {
        return failure(new EntityNotFoundError('Artist', id));
      }

      return success(result.rows[0]);
    } catch (error) {
      return failure(TechnicalError.from(error));
    }
  }

  /**
   * Delete an artist
   * @param id - Artist ID
   * @returns Result with the deleted artist record
   */
  async delete(id: string): Promise<Result<ArtistEntity>> {
    try {
      const query = `
        DELETE FROM artists
        WHERE id = $1
        RETURNING id, name, birth_date as "birthDate", genre,
                  created_at as "createdAt", updated_at as "updatedAt"
      `;
      
      const result = await this.db.query(query, [id]);
      
      if (result.rows.length === 0) {
        return failure(new EntityNotFoundError('Artist', id));
      }
      
      return success(result.rows[0]);
    } catch (error) {
      return failure(TechnicalError.from(error));
    }
  }

  /**
   * List all artists
   * @returns Result with array of artist records
   */
  async listAll(): Promise<Result<ArtistEntity[]>> {
    try {
      const query = `
        SELECT id, name, birth_date as "birthDate", genre,
               created_at as "createdAt", updated_at as "updatedAt"
        FROM artists
        ORDER BY name ASC
      `;
      
      const result = await this.db.query(query);
      
      return success(result.rows);
    } catch (error) {
      return failure(TechnicalError.from(error));
    }
  }
}
