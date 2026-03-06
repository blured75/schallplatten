import { Router, Request, Response } from 'express';
import { RecordsService } from '../services/RecordsService';
import { EntityNotFoundError } from '../errors/EntityNotFoundError';
import { Result } from '../types/Result';

const router = Router();
const service = new RecordsService();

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
 * GET /api/records
 * Query params: type, artist, label
 */
router.get('/', async (req: Request, res: Response) => {
  const { type, artist, label } = req.query as Record<string, string | undefined>;
  const result = await service.listRecords({
    type: type as 'VINYL' | 'CD' | undefined,
    artist,
    label,
  });
  send(res, result);
});

/**
 * GET /api/records/:id
 */
router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
  const result = await service.getRecordById(req.params.id);
  send(res, result);
});

/**
 * POST /api/records
 */
router.post('/', async (req: Request, res: Response) => {
  const result = await service.addRecord(req.body);
  console.log('POST /api/records result:', result);
  send(res, result, 201);
});

/**
 * PUT /api/records/:id
 */
router.put('/:id', async (req: Request<{ id: string }>, res: Response) => {
  const result = await service.updateRecord(req.params.id, req.body);
  send(res, result);
});

/**
 * DELETE /api/records/:id
 */
router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
  const result = await service.deleteRecord(req.params.id);
  send(res, result);
});

export default router;
