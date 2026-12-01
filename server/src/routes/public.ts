import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  computeBarberRating,
  parsePositiveIntId,
  sortCategories,
} from '../lib/domain';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { getAvailableDays, getAvailableSlots } from '../lib/slots';

const router = Router();

const galleryQuerySchema = z.object({
  category: z
    .enum(['HAIRCUT', 'INTERIOR'], {
      message: 'Категория галереи должна быть HAIRCUT или INTERIOR',
    })
    .optional(),
});

const slotsQuerySchema = z.object({
  date: z
    .string({ required_error: 'Укажите дату в формате ГГГГ-ММ-ДД' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Укажите дату в формате ГГГГ-ММ-ДД'),
  serviceIds: z
    .string({ required_error: 'Укажите хотя бы одну услугу' })
    .min(1, 'Укажите хотя бы одну услугу'),
  barberId: z.string().optional(),
});

const slotsDaysQuerySchema = z.object({
  serviceIds: z
    .string({ required_error: 'Укажите хотя бы одну услугу' })
    .min(1, 'Укажите хотя бы одну услугу'),
  barberId: z.string().optional(),
  fromDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Укажите дату в формате ГГГГ-ММ-ДД')
    .optional(),
  days: z
    .coerce.number({ invalid_type_error: 'Количество дней должно быть числом' })
    .int('Количество дней должно быть целым числом')
    .min(1, 'Минимум 1 день')
    .max(31, 'Максимум 31 день')
    .optional(),
});

function parseServiceIdsQuery(raw: string): number[] {
  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    throw new AppError(400, 'Укажите хотя бы одну услугу');
  }

  const ids = parts.map((part) =>
    parsePositiveIntId(part, 'Некорректный идентификатор услуги')
  );
  return Array.from(new Set(ids));
}

function parseOptionalBarberIdQuery(raw?: string): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'any' || trimmed === 'null') {
    return null;
  }
  return parsePositiveIntId(trimmed, 'Некорректный идентификатор мастера');
}

router.get(
  '/services',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const categoryFilter =
        typeof req.query.category === 'string'
          ? req.query.category.trim()
          : undefined;

      const allActiveServices = await prisma.service.findMany({
        where: { isActive: true },
        orderBy: [{ price: 'asc' }, { id: 'asc' }],
      });

      const categories = sortCategories(allActiveServices.map((s) => s.category));

      const filtered = categoryFilter
        ? allActiveServices.filter((s) => s.category === categoryFilter)
        : allActiveServices;

      const services = [...filtered].sort((a, b) => {
        const catDiff =
          categories.indexOf(a.category) - categories.indexOf(b.category);
        if (catDiff !== 0) return catDiff;
        return a.id - b.id;
      });

      res.status(200).json({
        services,
        categories,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/barbers',
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const barbersRaw = await prisma.barber.findMany({
        where: { isActive: true },
        orderBy: { id: 'asc' },
        include: {
          barberServices: {
            include: {
              service: true,
            },
          },
          schedules: {
            where: { isWorking: true },
            orderBy: { dayOfWeek: 'asc' },
            select: { dayOfWeek: true },
          },
          reviews: {
            select: { rating: true },
          },
        },
      });

      const barbers = barbersRaw.map((barber) => {
        const { rating, reviewCount } = computeBarberRating(barber.reviews);
        const services = barber.barberServices
          .map((bs) => bs.service)
          .filter((svc) => svc.isActive)
          .sort((a, b) => a.id - b.id)
          .map((svc) => ({
            id: svc.id,
            name: svc.name,
            category: svc.category,
            price: svc.price,
            durationMinutes: svc.durationMinutes,
          }));

        return {
          id: barber.id,
          fullName: barber.fullName,
          position: barber.position,
          bio: barber.bio,
          photoUrl: barber.photoUrl,
          isActive: barber.isActive,
          rating,
          reviewCount,
          services,
          workingDays: barber.schedules.map((s) => s.dayOfWeek),
        };
      });

      res.status(200).json({ barbers });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/barbers/:id',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const barberId = parsePositiveIntId(
        req.params.id,
        'Некорректный идентификатор мастера'
      );
      const includeInactive = req.query.includeInactive === 'true';

      const barber = await prisma.barber.findUnique({
        where: { id: barberId },
        include: {
          barberServices: {
            include: {
              service: true,
            },
          },
          schedules: {
            orderBy: { dayOfWeek: 'asc' },
          },
          reviews: {
            orderBy: { createdAt: 'desc' },
            include: {
              client: {
                select: { name: true },
              },
            },
          },
        },
      });

      if (!barber || (!barber.isActive && !includeInactive)) {
        throw new AppError(404, 'Мастер не найден');
      }

      const { rating, reviewCount } = computeBarberRating(barber.reviews);

      const services = barber.barberServices
        .map((bs) => bs.service)
        .filter((svc) => svc.isActive)
        .sort((a, b) => a.id - b.id)
        .map((svc) => ({
          id: svc.id,
          name: svc.name,
          category: svc.category,
          price: svc.price,
          durationMinutes: svc.durationMinutes,
        }));

      res.status(200).json({
        barber: {
          id: barber.id,
          fullName: barber.fullName,
          position: barber.position,
          bio: barber.bio,
          photoUrl: barber.photoUrl,
          isActive: barber.isActive,
          rating,
          reviewCount,
          services,
          workingDays: barber.schedules
            .filter((s) => s.isWorking)
            .map((s) => s.dayOfWeek),
          schedules: barber.schedules.map((s) => ({
            id: s.id,
            barberId: s.barberId,
            dayOfWeek: s.dayOfWeek,
            isWorking: s.isWorking,
            startTime: s.startTime,
            endTime: s.endTime,
          })),
          reviews: barber.reviews.map((rev) => ({
            id: rev.id,
            rating: rev.rating,
            comment: rev.comment,
            createdAt: rev.createdAt.toISOString(),
            clientName: rev.client.name,
          })),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/gallery',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { category } = galleryQuerySchema.parse(req.query);

      const items = await prisma.galleryItem.findMany({
        where: category ? { category } : undefined,
        orderBy: { id: 'asc' },
      });

      res.status(200).json({ items });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/slots/days',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = slotsDaysQuerySchema.parse(req.query);
      const serviceIds = parseServiceIdsQuery(query.serviceIds);
      const barberId = parseOptionalBarberIdQuery(query.barberId);

      const result = await getAvailableDays({
        fromDate: query.fromDate,
        days: query.days ?? 14,
        serviceIds,
        barberId,
      });

      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/slots',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = slotsQuerySchema.parse(req.query);
      const serviceIds = parseServiceIdsQuery(query.serviceIds);
      const barberId = parseOptionalBarberIdQuery(query.barberId);

      const result = await getAvailableSlots({
        date: query.date,
        serviceIds,
        barberId,
      });

      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
