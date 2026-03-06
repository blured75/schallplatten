/* ── Artists ── */
export interface GetArtistDto {
  id: number;
  name: string;
  birthDate?: Date;
  genre?: string;
}

export interface CreateArtistDto {
  name: string;
  birthDate?: Date;
  genre?: string;
}

export type UpdateArtistDto = Partial<CreateArtistDto>;

/* ── Records ── */

export type RecordType = 'VINYL' | 'CD';

export interface GetRecordDto {
  id: number;
  title: string;
  artists?: GetArtistDto[];
  date?: Date;
  label?: string;
  refLabel?: string;
  type: RecordType;
}

export interface CreateRecordDto {
  title: string;
  artistIds?: number[];
  date?: Date;
  label?: string;
  refLabel?: string;
  type: RecordType;
}

export type UpdateRecordDto = Partial<CreateRecordDto>;
