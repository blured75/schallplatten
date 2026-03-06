import { GetArtistDto } from "./ArtistDto";

export type RecordTypeDto = 'VINYL' | 'CD';

export interface CreateRecordDto {
  title: string;
  artistIds?: string[];
  date?: Date;
  label?: string;
  refLabel?: string;
  type: RecordTypeDto;
}

export type UpdateRecordDto = Partial<CreateRecordDto>;

export interface GetRecordDto {
  id: string;
  title: string;
  artists?: GetArtistDto[];
  date?: Date;
  label?: string;
  refLabel?: string;
  type: RecordTypeDto;
}