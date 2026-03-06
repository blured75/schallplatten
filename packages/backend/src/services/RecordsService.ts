import { ArtistDAO } from "../dao/ArtistDAO";
import { RecordDAO } from "../dao/RecordDAO";
import { RecordArtistDAO } from "../dao/RecordArtistDAO";
import { GetArtistDto } from "../dto/ArtistDto";
import { CreateRecordDto, GetRecordDto, UpdateRecordDto } from "../dto/RecordDto";
import { ArtistEntity } from "../entities/ArtistEntity";
import { RecordEntity, RecordType } from "../entities/RecordEntity";
import { Result, success, failure } from "../types/Result";

export class RecordsService {

  private artistDAO: ArtistDAO;
  private recordDAO: RecordDAO;
  private recordArtistDAO: RecordArtistDAO;

  constructor() {
    this.artistDAO = new ArtistDAO();
    this.recordDAO = new RecordDAO();
    this.recordArtistDAO = new RecordArtistDAO();
  }

  async addRecord(data: CreateRecordDto): Promise<Result<GetRecordDto>> {
    const recordResult = await this.recordDAO.create(data);
    if (!recordResult.success) return recordResult;

    const artists: GetArtistDto[] = [];
    for (const artistId of data.artistIds ?? []) {
      const artistResult = await this.artistDAO.findById(artistId);
      if (!artistResult.success) return failure(new Error(`Artist ${artistId} not found`));
      await this.recordArtistDAO.addArtistToRecord(recordResult.data.id, artistId);
      artists.push(toArtistDto(artistResult.data));
    }

    return success(toRecordDto(recordResult.data, artists));
  }

  async updateRecord(id: string, data: UpdateRecordDto): Promise<Result<GetRecordDto>> {
    const updateResult = await this.recordDAO.update(id, data);
    if (!updateResult.success) return updateResult;

    if (data.artistIds !== undefined) {
      await this.recordArtistDAO.removeAllArtistsFromRecord(id);
      for (const artistId of data.artistIds) {
        const artistResult = await this.artistDAO.findById(artistId);
        if (!artistResult.success) return failure(new Error(`Artist ${artistId} not found`));
        await this.recordArtistDAO.addArtistToRecord(id, artistId);
      }
    }

    return this.getRecordById(id);
  }

  async deleteRecord(id: string): Promise<Result<GetRecordDto>> {
    const record = await this.getRecordById(id);
    if (!record.success) return record;
    const deleteResult = await this.recordDAO.delete(id);
    if (!deleteResult.success) return deleteResult;
    return record;
  }

  async removeRecord(id: string): Promise<Result<GetRecordDto>> {
    return this.deleteRecord(id);
  }

  async listRecords(filters?: {
    type?: RecordType;
    artist?: string;
    label?: string;
  }): Promise<Result<GetRecordDto[]>> {
    let recordIdFilter: Set<string> | undefined;

    if (filters?.artist) {
      const artistResult = await this.artistDAO.findByName(filters.artist);
      if (!artistResult.success) return success([]);
      const recordIdResults = await Promise.all(
        artistResult.data.map(a => this.recordArtistDAO.getRecordIdsByArtistId(a.id))
      );
      recordIdFilter = new Set(recordIdResults.flatMap(r => r.success ? r.data : []));
      if (recordIdFilter.size === 0) return success([]);
    }

    const listResult = await this.recordDAO.list({ type: filters?.type, label: filters?.label });
    if (!listResult.success) return listResult;

    const records = recordIdFilter
      ? listResult.data.filter(r => recordIdFilter!.has(r.id))
      : listResult.data;

    const dtos = await Promise.all(records.map(record => this._attachArtists(record)));
    return success(dtos);
  }

  async getRecordById(id: string): Promise<Result<GetRecordDto>> {
    const recordResult = await this.recordDAO.findById(id);
    if (!recordResult.success) return recordResult;
    const dto = await this._attachArtists(recordResult.data);
    return success(dto);
  }

  private async _attachArtists(record: RecordEntity): Promise<GetRecordDto> {
    const artistIdsResult = await this.recordArtistDAO.getArtistIdsByRecordId(record.id);
    const artists: GetArtistDto[] = [];
    if (artistIdsResult.success) {
      for (const artistId of artistIdsResult.data) {
        const artistResult = await this.artistDAO.findById(artistId);
        if (artistResult.success) artists.push(toArtistDto(artistResult.data));
      }
    }
    return toRecordDto(record, artists);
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

function toRecordDto(record: RecordEntity, artists: GetArtistDto[]): GetRecordDto {
  return {
    id: record.id,
    title: record.title,
    artists,
    ...(record.date != null && { date: record.date }),
    ...(record.label != null && { label: record.label }),
    ...(record.refLabel != null && { refLabel: record.refLabel }),
    type: record.type,
  };
}
