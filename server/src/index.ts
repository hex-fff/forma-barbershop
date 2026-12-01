import 'dotenv/config';
import cors from 'cors';
import express, { type Request, type Response } from 'express';
import { errorHandler } from './middleware/error';
import adminRouter from './routes/admin';
import appointmentsRouter from './routes/appointments';
import authRouter from './routes/auth';
import barberRouter from './routes/barber';
import publicRouter from './routes/public';
import reviewsRouter from './routes/reviews';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRouter);
app.use('/api/appointments', appointmentsRouter);
app.use('/api/reviews', reviewsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/barber', barberRouter);
app.use('/api', publicRouter);

app.use('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({
    message: 'Маршрут не найден',
  });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Сервер FORMA запущен на http://localhost:${PORT}`);
});
