import { ArtistDAO } from "../dao/ArtistDAO";
import { CreateArtistDto, GetArtistDto, UpdateArtistDto } from "../dto/ArtistDto";
import { ArtistEntity } from "../entities/ArtistEntity";
import { EntityNotFoundError } from "../errors/EntityNotFoundError";
import { Result, success } from "../types/Result";

export class ArtistsService {

  private artistDAO: ArtistDAO;

  constructor() {
    this.artistDAO = new ArtistDAO();
  }

  async addArtist(data: CreateArtistDto): Promise<Result<GetArtistDto>> {
    const result = await this.artistDAO.create(data);
    if (!result.success) return result;
    return success(toArtistDto(result.data));
  }

  async getArtistById(id: string): Promise<Result<GetArtistDto>> {
    const result = await this.artistDAO.findById(id);
    if (!result.success) return result;
    return success(toArtistDto(result.data));
  }

  async getArtistsByName(name: string): Promise<Result<GetArtistDto[]>> {
    const result = await this.artistDAO.findByName(name);
    
    if (!result.success)
      if (result.error instanceof EntityNotFoundError) {
        return success([]);
      }

    if (!result.success) return result;
    return success(result.data.map(toArtistDto));
  }

  async listArtists(): Promise<Result<GetArtistDto[]>> {
    const result = await this.artistDAO.listAll();
    if (!result.success) return result;
    return success(result.data.map(toArtistDto));
  }

  async updateArtist(id: string, data: UpdateArtistDto): Promise<Result<GetArtistDto>> {
    const result = await this.artistDAO.update(id, data);
    if (!result.success) return result;
    return success(toArtistDto(result.data));
  }

  async deleteArtist(id: string): Promise<Result<GetArtistDto>> {
    const result = await this.artistDAO.delete(id);
    if (!result.success) return result;
    return success(toArtistDto(result.data));
  }
}

function toArtistDto(artist: ArtistEntity): GetArtistDto {
  return {
    id: artist.id,
    name: artist.name,
    ...(artist.birthDate != null && { birthDate: artist.birthDate }),
    ...(artist.genre != null && { genre: artist.genre }),
  };
}
