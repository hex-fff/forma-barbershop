import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { computeBarberRating } from '../lib/domain';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

const createReviewSchema = z.object({
  appointmentId: z
    .number({
      required_error: 'Укажите запись',
      invalid_type_error: 'Некорректный идентификатор записи',
    })
    .int('Некорректный идентификатор записи')
    .positive('Некорректный идентификатор записи'),
  rating: z
    .number({
      required_error: 'Выберите оценку от 1 до 5',
      invalid_type_error: 'Оценка должна быть числом от 1 до 5',
    })
    .int('Оценка должна быть целым числом')
    .min(1, 'Оценка должна быть от 1 до 5')
    .max(5, 'Оценка должна быть от 1 до 5'),
  comment: z
    .string({ required_error: 'Напишите короткий отзыв (от 3 символов)' })
    .trim()
    .min(3, 'Напишите короткий отзыв (от 3 символов)')
    .max(1000, 'Отзыв не должен превышать 1000 символов'),
});

router.post(
  '/',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user!;
      const { appointmentId, rating, comment } = createReviewSchema.parse(req.body);

      const appointment = await prisma.appointment.findUnique({
        where: { id: appointmentId },
        include: {
          review: { select: { id: true } },
        },
      });

      if (!appointment) {
        throw new AppError(404, 'Запись не найдена');
      }

      const isOwner =
        appointment.clientId === user.id || appointment.clientPhone === user.phone;
      if (!isOwner) {
        throw new AppError(403, 'Вы можете оставлять отзывы только на свои визиты');
      }

      if (appointment.status !== 'COMPLETED') {
        throw new AppError(
          400,
          'Оставить отзыв можно только после завершенного визита'
        );
      }

      if (appointment.review) {
        throw new AppError(409, 'Вы уже оставили отзыв на этот визит');
      }

      const createdReview = await prisma.review.create({
        data: {
          appointmentId: appointment.id,
          clientId: user.id,
          barberId: appointment.barberId,
          rating,
          comment,
        },
      });

      const barberReviews = await prisma.review.findMany({
        where: { barberId: appointment.barberId },
        select: { rating: true },
      });

      const { rating: barberRating } = computeBarberRating(barberReviews);

      res.status(201).json({
        message: 'Спасибо за ваш отзыв!',
        review: createdReview,
        barberRating,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
