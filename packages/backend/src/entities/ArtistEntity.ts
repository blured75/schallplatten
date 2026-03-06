export interface ArtistEntity {
  id: string;
  name: string;
  birthDate: Date | null;
  genre: string | null;
  createdAt: Date;
  updatedAt: Date;
}
