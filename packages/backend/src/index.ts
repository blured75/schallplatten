import 'dotenv/config';
import express from 'express';
import recordsRouter from './controllers/RecordsController';
import artistsRouter from './controllers/ArtistsController';

const app = express();
const PORT = process.env.PORT ?? 3000;

app.use(express.json());

app.use('/api/records', recordsRouter);
app.use('/api/artists', artistsRouter);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`🎵 Schallplatten backend running on http://localhost:${PORT}`);
});

export default app;

