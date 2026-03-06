export interface CreateArtistDto {
  name: string;
  birthDate?: Date;
  genre?: string;
}

export type UpdateArtistDto = Partial<CreateArtistDto>;

export interface GetArtistDto {
  id: string;
  name: string;
  birthDate?: Date;
  genre?: string;
}