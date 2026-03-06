import { Router, Request, Response } from 'express';
import { ArtistsService } from '../services/ArtistsService';
import { EntityNotFoundError } from '../errors/EntityNotFoundError';
import { Result } from '../types/Result';

const router = Router();
const service = new ArtistsService();

function send<T>(res: Response, result: Result<T>, statusOnSuccess = 200): void {
  if (result.success) {
    res.status(statusOnSuccess).json(result.data);
  } else if (result.error instanceof EntityNotFoundError) {
    res.status(404).json({ error: result.error.message });
  } else {
    res.status(500).json({ error: result.error.message });
  }
}

/**
 * GET /api/artists
 */
router.get('/', async (_req: Request, res: Response) => {
  const result = await service.listArtists();
  send(res, result);
});

/**
 * GET /api/artists/search?name=...
 */
router.get('/search', async (req: Request, res: Response) => {
  const { name } = req.query as { name?: string };
  if (!name) {
    res.status(400).json({ error: 'Query param "name" is required' });
    return;
  }
  const result = await service.getArtistsByName(name);
  send(res, result);
});

/**
 * GET /api/artists/:id
 */
router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
  const result = await service.getArtistById(req.params.id);
  send(res, result);
});

/**
 * POST /api/artists
 */
router.post('/', async (req: Request, res: Response) => {
  const result = await service.addArtist(req.body);
  send(res, result, 201);
});

/**
 * PUT /api/artists/:id
 */
router.put('/:id', async (req: Request<{ id: string }>, res: Response) => {
  const result = await service.updateArtist(req.params.id, req.body);
  send(res, result);
});

/**
 * DELETE /api/artists/:id
 */
router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
  const result = await service.deleteArtist(req.params.id);
  send(res, result);
});

export default router;
