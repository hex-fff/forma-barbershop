import bcrypt from 'bcryptjs';
import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  APPOINTMENT_INCLUDE,
  formatAppointmentDto,
} from '../lib/appointmentHelpers';
import {
  addDaysToIsoDate,
  computeBarberRating,
  getLocalDateTimeStrings,
  getMondayBasedDayFromIsoDate,
  minutesToTime,
  parseIsoDateParts,
  parsePositiveIntId,
  sortCategories,
  timeToMinutes,
} from '../lib/domain';
import { AppError } from '../lib/errors';
import { PHONE_VALIDATION_ERROR, tryNormalizePhone } from '../lib/phone';
import { prisma } from '../lib/prisma';
import { getAvailableSlots, loadActiveServicesSummary } from '../lib/slots';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();

router.use(requireAuth, requireRole('ADMIN'));

const DEFAULT_BARBER_PHOTO =
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80';

const APPOINTMENTS_QUERY_SCHEMA = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Укажите дату в формате ГГГГ-ММ-ДД')
    .optional(),
  view: z.enum(['day', 'week']).default('day'),
  barberId: z.string().optional(),
  includeCancelled: z.enum(['true', 'false']).optional(),
});

const ADMIN_CREATE_APPOINTMENT_SCHEMA = z.object({
  clientName: z
    .string({ required_error: 'Укажите имя клиента' })
    .trim()
    .min(2, 'Имя клиента должно содержать не менее 2 символов')
    .max(100, 'Имя клиента слишком длинное'),
  clientPhone: z
    .string({ required_error: 'Укажите телефон клиента' })
    .trim()
    .min(1, 'Укажите телефон клиента'),
  barberId: z
    .number({ required_error: 'Выберите мастера' })
    .int('Некорректный идентификатор мастера')
    .positive('Некорректный идентификатор мастера'),
  serviceIds: z
    .array(z.number().int().positive())
    .min(1, 'Выберите хотя бы одну услугу'),
  date: z
    .string({ required_error: 'Укажите дату' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Укажите дату в формате ГГГГ-ММ-ДД'),
  startTime: z
    .string({ required_error: 'Укажите время начала' })
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Укажите время в формате ЧЧ:ММ'),
  notes: z
    .string()
    .trim()
    .max(500, 'Заметка не должна превышать 500 символов')
    .optional(),
});

const ADMIN_UPDATE_APPOINTMENT_SCHEMA = z.object({
  clientName: z
    .string()
    .trim()
    .min(2, 'Имя клиента должно содержать не менее 2 символов')
    .max(100, 'Имя клиента слишком длинное')
    .optional(),
  clientPhone: z.string().trim().min(1).optional(),
  barberId: z.number().int().positive().optional(),
  serviceIds: z
    .array(z.number().int().positive())
    .min(1, 'Выберите хотя бы одну услугу')
    .optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Укажите дату в формате ГГГГ-ММ-ДД')
    .optional(),
  startTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Укажите время в формате ЧЧ:ММ')
    .optional(),
  notes: z.string().trim().max(500).optional(),
  status: z.enum(['CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW']).optional(),
});

const CREATE_SERVICE_SCHEMA = z.object({
  category: z
    .string({ required_error: 'Укажите категорию' })
    .trim()
    .min(2, 'Название категории от 2 символов')
    .max(60, 'Название категории до 60 символов'),
  name: z
    .string({ required_error: 'Укажите название услуги' })
    .trim()
    .min(2, 'Название услуги от 2 символов')
    .max(120, 'Название услуги до 120 символов'),
  description: z
    .string()
    .trim()
    .max(500, 'Описание до 500 символов')
    .default(''),
  price: z
    .number({ required_error: 'Укажите стоимость' })
    .int('Стоимость должна быть целым числом')
    .min(0, 'Стоимость не может быть отрицательной')
    .max(100000, 'Стоимость не должна превышать 100 000 ₽'),
  durationMinutes: z
    .number({ required_error: 'Укажите длительность' })
    .int('Длительность должна быть целым числом')
    .min(15, 'Минимальная длительность — 15 минут')
    .max(240, 'Максимальная длительность — 240 минут')
    .refine((v) => v % 15 === 0, 'Длительность должна быть кратна 15 минутам'),
  isActive: z.boolean().default(true),
  barberIds: z.array(z.number().int().positive()).optional(),
});

const UPDATE_SERVICE_SCHEMA = z.object({
  category: z.string().trim().min(2).max(60).optional(),
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  price: z.number().int().min(0).max(100000).optional(),
  durationMinutes: z
    .number()
    .int()
    .min(15)
    .max(240)
    .refine((v) => v % 15 === 0, 'Длительность должна быть кратна 15 минутам')
    .optional(),
  isActive: z.boolean().optional(),
  barberIds: z.array(z.number().int().positive()).optional(),
});

const CREATE_BARBER_SCHEMA = z.object({
  fullName: z
    .string({ required_error: 'Укажите имя и фамилию мастера' })
    .trim()
    .min(2, 'Имя должно содержать от 2 символов')
    .max(100, 'Имя слишком длинное'),
  position: z
    .string({ required_error: 'Укажите должность' })
    .trim()
    .min(2, 'Должность от 2 символов')
    .max(80, 'Должность до 80 символов'),
  bio: z.string().trim().max(600, 'Описание до 600 символов').default(''),
  photoUrl: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^https?:\/\/.+/.test(val),
      'Укажите корректную ссылку http:// или https://'
    )
    .default(''),
  serviceIds: z.array(z.number().int().positive()).default([]),
  account: z
    .object({
      phone: z.string().trim().min(1, 'Укажите телефон для входа'),
      password: z
        .string()
        .min(6, 'Пароль должен содержать не менее 6 символов')
        .max(100),
    })
    .optional(),
});

const UPDATE_BARBER_SCHEMA = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  position: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(600).optional(),
  photoUrl: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^https?:\/\/.+/.test(val),
      'Укажите корректную ссылку http:// или https://'
    )
    .optional(),
  isActive: z.boolean().optional(),
  serviceIds: z.array(z.number().int().positive()).optional(),
});

const UPDATE_SCHEDULE_SCHEMA = z.object({
  schedules: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        isWorking: z.boolean(),
        startTime: z
          .string()
          .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Формат времени ЧЧ:ММ'),
        endTime: z
          .string()
          .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Формат времени ЧЧ:ММ'),
      })
    )
    .length(7, 'Необходимо передать график для всех 7 дней недели'),
});

function serializeAdminBarber(barber: {
  id: number;
  userId: number | null;
  fullName: string;
  position: string;
  bio: string;
  photoUrl: string;
  isActive: boolean;
  user: { phone: string } | null;
  barberServices: { serviceId: number }[];
  schedules: {
    id: number;
    barberId: number;
    dayOfWeek: number;
    isWorking: boolean;
    startTime: string;
    endTime: string;
  }[];
  reviews: { rating: number }[];
}) {
  const { rating, reviewCount } = computeBarberRating(barber.reviews);
  return {
    id: barber.id,
    userId: barber.userId,
    fullName: barber.fullName,
    position: barber.position,
    bio: barber.bio,
    photoUrl: barber.photoUrl,
    isActive: barber.isActive,
    userPhone: barber.user?.phone ?? null,
    rating,
    reviewCount,
    serviceIds: barber.barberServices.map((bs) => bs.serviceId),
    schedules: [...barber.schedules].sort((a, b) => a.dayOfWeek - b.dayOfWeek),
  };
}

function areArraysEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort((x, y) => x - y);
  const sortedB = [...b].sort((x, y) => x - y);
  return sortedA.every((val, idx) => val === sortedB[idx]);
}

router.get(
  '/slots',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const schema = z.object({
        date: z
          .string({ required_error: 'Укажите дату' })
          .regex(/^\d{4}-\d{2}-\d{2}$/, 'Формат даты ГГГГ-ММ-ДД'),
        serviceIds: z.string({ required_error: 'Укажите услуги' }).min(1),
        barberId: z.string().optional(),
        excludeAppointmentId: z.string().optional(),
      });
      const q = schema.parse(req.query);
      const serviceIds = Array.from(
        new Set(
          q.serviceIds
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .map((s) => parsePositiveIntId(s, 'Некорректный ID услуги'))
        )
      );
      if (serviceIds.length === 0) {
        throw new AppError(400, 'Укажите хотя бы одну услугу');
      }
      const barberId =
        q.barberId && q.barberId.trim() !== ''
          ? parsePositiveIntId(q.barberId.trim(), 'Некорректный ID мастера')
          : null;
      const excludeAppointmentId =
        q.excludeAppointmentId && q.excludeAppointmentId.trim() !== ''
          ? parsePositiveIntId(
              q.excludeAppointmentId.trim(),
              'Некорректный ID записи'
            )
          : undefined;

      const result = await getAvailableSlots({
        date: q.date,
        serviceIds,
        barberId,
        excludeAppointmentId,
      });

      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/overview',
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { todayDate } = getLocalDateTimeStrings();

      const [
        activeServices,
        activeBarbers,
        todayAppointments,
        todayConfirmed,
        todayCompleted,
        totalReviews,
      ] = await Promise.all([
        prisma.service.count({ where: { isActive: true } }),
        prisma.barber.count({ where: { isActive: true } }),
        prisma.appointment.count({
          where: {
            date: todayDate,
            status: { not: 'CANCELLED' },
          },
        }),
        prisma.appointment.count({
          where: {
            date: todayDate,
            status: 'CONFIRMED',
          },
        }),
        prisma.appointment.count({
          where: {
            date: todayDate,
            status: 'COMPLETED',
          },
        }),
        prisma.review.count(),
      ]);

      res.status(200).json({
        stats: {
          activeServices,
          activeBarbers,
          todayAppointments,
          todayConfirmed,
          todayCompleted,
          totalReviews,
        },
        todayDate,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/appointments',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = APPOINTMENTS_QUERY_SCHEMA.parse(req.query);
      const { todayDate, currentTime } = getLocalDateTimeStrings();
      const targetDate = query.date ?? todayDate;
      parseIsoDateParts(targetDate);

      let filterBarberId: number | undefined;
      if (query.barberId && query.barberId.trim() !== '') {
        filterBarberId = parsePositiveIntId(
          query.barberId.trim(),
          'Некорректный идентификатор мастера'
        );
      }

      const includeCancelled = query.includeCancelled === 'true';

      let rangeStart = targetDate;
      let rangeEnd = targetDate;
      if (query.view === 'week') {
        const dow = getMondayBasedDayFromIsoDate(targetDate);
        rangeStart = addDaysToIsoDate(targetDate, -dow);
        rangeEnd = addDaysToIsoDate(rangeStart, 6);
      }

      const appointmentsRaw = await prisma.appointment.findMany({
        where: {
          date:
            rangeStart === rangeEnd
              ? rangeStart
              : { gte: rangeStart, lte: rangeEnd },
          ...(filterBarberId !== undefined ? { barberId: filterBarberId } : {}),
          ...(includeCancelled ? {} : { status: { not: 'CANCELLED' } }),
        },
        orderBy: [{ date: 'asc' }, { startTime: 'asc' }, { id: 'asc' }],
        include: APPOINTMENT_INCLUDE,
      });

      const barberIdsInRange = Array.from(
        new Set(appointmentsRaw.map((a) => a.barberId))
      );

      const barbersRaw = await prisma.barber.findMany({
        where:
          filterBarberId !== undefined
            ? { id: filterBarberId }
            : {
                OR: [{ isActive: true }, { id: { in: barberIdsInRange } }],
              },
        orderBy: [{ isActive: 'desc' }, { id: 'asc' }],
        include: {
          schedules: {
            orderBy: { dayOfWeek: 'asc' },
          },
        },
      });

      res.status(200).json({
        view: query.view,
        date: targetDate,
        rangeStart,
        rangeEnd,
        todayDate,
        barbers: barbersRaw.map((b) => ({
          id: b.id,
          fullName: b.fullName,
          position: b.position,
          photoUrl: b.photoUrl,
          isActive: b.isActive,
          schedules: b.schedules,
        })),
        appointments: appointmentsRaw.map((appt) =>
          formatAppointmentDto(appt, todayDate, currentTime)
        ),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/appointments',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = ADMIN_CREATE_APPOINTMENT_SCHEMA.parse(req.body);
      parseIsoDateParts(parsed.date);

      const normalizedPhone = tryNormalizePhone(parsed.clientPhone);
      if (!normalizedPhone) {
        throw new AppError(400, PHONE_VALIDATION_ERROR, {
          clientPhone: [PHONE_VALIDATION_ERROR],
        });
      }

      const { todayDate, currentTime } = getLocalDateTimeStrings();
      if (parsed.date < todayDate) {
        throw new AppError(400, 'Нельзя создать запись на прошедшую дату');
      }

      const created = await prisma.$transaction(async (tx) => {
        const availability = await getAvailableSlots({
          date: parsed.date,
          serviceIds: parsed.serviceIds,
          barberId: parsed.barberId,
          tx,
        });

        const matchedSlot = availability.slots.find(
          (slot) => slot.time === parsed.startTime
        );

        if (!matchedSlot) {
          throw new AppError(
            409,
            'Выбранное время недоступно или уже занято у этого мастера'
          );
        }

        const existingUser = await tx.user.findUnique({
          where: { phone: normalizedPhone },
          select: { id: true },
        });

        const { services: orderedServices, totalDuration, totalPrice } =
          await loadActiveServicesSummary(tx, parsed.serviceIds);

        return tx.appointment.create({
          data: {
            clientId: existingUser?.id ?? null,
            clientName: parsed.clientName.trim(),
            clientPhone: normalizedPhone,
            barberId: parsed.barberId,
            date: parsed.date,
            startTime: parsed.startTime,
            endTime: matchedSlot.endTime,
            totalPrice,
            totalDuration,
            status: 'CONFIRMED',
            createdBy: 'ADMIN',
            notes: parsed.notes?.trim() ?? '',
            services: {
              create: orderedServices.map((svc) => ({
                serviceId: svc.id,
                priceAtBooking: svc.price,
                durationAtBooking: svc.durationMinutes,
              })),
            },
          },
          include: APPOINTMENT_INCLUDE,
        });
      });

      res.status(201).json({
        message: 'Запись создана',
        appointment: formatAppointmentDto(created, todayDate, currentTime),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/appointments/:id',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const appointmentId = parsePositiveIntId(
        req.params.id,
        'Некорректный идентификатор записи'
      );
      const parsed = ADMIN_UPDATE_APPOINTMENT_SCHEMA.parse(req.body);
      const { todayDate, currentTime } = getLocalDateTimeStrings();

      const updated = await prisma.$transaction(async (tx) => {
        const existing = await tx.appointment.findUnique({
          where: { id: appointmentId },
          include: {
            services: {
              orderBy: { id: 'asc' },
            },
            review: {
              select: { id: true },
            },
          },
        });

        if (!existing) {
          throw new AppError(404, 'Запись не найдена');
        }

        if (existing.review !== null) {
          const barberChangedByPatch =
            parsed.barberId !== undefined && parsed.barberId !== existing.barberId;
          const revertingCompletedByPatch =
            existing.status === 'COMPLETED' &&
            parsed.status !== undefined &&
            parsed.status !== 'COMPLETED';

          if (barberChangedByPatch || revertingCompletedByPatch) {
            throw new AppError(
              400,
              'По этому визиту уже оставлен отзыв — нельзя изменить статус или мастера'
            );
          }
        }

        const existingServiceIds = existing.services.map((s) => s.serviceId);
        const nextBarberId = parsed.barberId ?? existing.barberId;
        const nextDate = parsed.date ?? existing.date;
        const nextStartTime = parsed.startTime ?? existing.startTime;
        const nextStatus = parsed.status ?? existing.status;
        const nextServiceIds = parsed.serviceIds
          ? Array.from(new Set(parsed.serviceIds))
          : existingServiceIds;

        parseIsoDateParts(nextDate);

        let nextClientName = existing.clientName;
        if (parsed.clientName !== undefined) {
          nextClientName = parsed.clientName.trim();
        }

        let nextClientPhone = existing.clientPhone;
        let nextClientId = existing.clientId;
        if (parsed.clientPhone !== undefined) {
          const normalized = tryNormalizePhone(parsed.clientPhone);
          if (!normalized) {
            throw new AppError(400, PHONE_VALIDATION_ERROR, {
              clientPhone: [PHONE_VALIDATION_ERROR],
            });
          }
          nextClientPhone = normalized;
          if (normalized !== existing.clientPhone) {
            const matchedUser = await tx.user.findUnique({
              where: { phone: normalized },
              select: { id: true },
            });
            nextClientId = matchedUser?.id ?? null;
          }
        }

        const isExistingInPast =
          existing.date < todayDate ||
          (existing.date === todayDate && existing.startTime < currentTime);

        const barberChanged = nextBarberId !== existing.barberId;
        const dateChanged = nextDate !== existing.date;
        const timeChanged = nextStartTime !== existing.startTime;
        const scheduleFieldChanged = barberChanged || dateChanged || timeChanged;
        const servicesChanged = !areArraysEqual(
          nextServiceIds,
          existingServiceIds
        );
        const restoringCancelled =
          existing.status === 'CANCELLED' && nextStatus === 'CONFIRMED';

        let nextTotalPrice = existing.totalPrice;
        let nextTotalDuration = existing.totalDuration;
        let nextEndTime = existing.endTime;

        if ((scheduleFieldChanged || restoringCancelled) && nextDate < todayDate) {
          throw new AppError(
            400,
            'Невозможно перенести запись на прошедшую дату'
          );
        }

        const skipSlotsForPastDetailEdit =
          isExistingInPast && !scheduleFieldChanged && !restoringCancelled;

        const needsSlotValidation =
          nextStatus !== 'CANCELLED' &&
          !skipSlotsForPastDetailEdit &&
          (scheduleFieldChanged || servicesChanged || restoringCancelled);

        if (needsSlotValidation) {
          if (nextDate < todayDate) {
            throw new AppError(
              400,
              'Невозможно перенести запись на прошедшую дату'
            );
          }

          const availability = await getAvailableSlots({
            date: nextDate,
            serviceIds: nextServiceIds,
            barberId: nextBarberId,
            excludeAppointmentId: existing.id,
            tx,
          });

          const matchedSlot = availability.slots.find(
            (slot) => slot.time === nextStartTime
          );
          if (!matchedSlot) {
            throw new AppError(
              409,
              'Невозможно перенести: выбранный слот занят или вне рабочего графика мастера'
            );
          }

          nextTotalPrice = availability.totalPrice;
          nextTotalDuration = availability.totalDuration;
          nextEndTime = matchedSlot.endTime;
        }

        if (servicesChanged) {
          const { services: orderedServices, totalDuration, totalPrice } =
            await loadActiveServicesSummary(tx, nextServiceIds);
          nextTotalPrice = totalPrice;
          nextTotalDuration = totalDuration;
          if (!needsSlotValidation) {
            nextEndTime = minutesToTime(
              timeToMinutes(nextStartTime) + totalDuration
            );
          }

          await tx.appointmentService.deleteMany({
            where: { appointmentId: existing.id },
          });

          await tx.appointmentService.createMany({
            data: orderedServices.map((svc) => ({
              appointmentId: existing.id,
              serviceId: svc.id,
              priceAtBooking: svc.price,
              durationAtBooking: svc.durationMinutes,
            })),
          });
        }

        return tx.appointment.update({
          where: { id: existing.id },
          data: {
            clientId: nextClientId,
            clientName: nextClientName,
            clientPhone: nextClientPhone,
            barberId: nextBarberId,
            date: nextDate,
            startTime: nextStartTime,
            endTime: nextEndTime,
            totalPrice: nextTotalPrice,
            totalDuration: nextTotalDuration,
            status: nextStatus,
            notes:
              parsed.notes !== undefined ? parsed.notes.trim() : existing.notes,
          },
          include: APPOINTMENT_INCLUDE,
        });
      });

      res.status(200).json({
        message: 'Запись обновлена',
        appointment: formatAppointmentDto(updated, todayDate, currentTime),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/services',
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const allServices = await prisma.service.findMany({
        orderBy: [{ price: 'asc' }, { id: 'asc' }],
        include: {
          barberServices: {
            select: { barberId: true },
          },
          _count: {
            select: {
              appointmentServices: true,
            },
          },
        },
      });

      const categories = sortCategories(allServices.map((s) => s.category));

      const sorted = [...allServices].sort((a, b) => {
        const catDiff =
          categories.indexOf(a.category) - categories.indexOf(b.category);
        if (catDiff !== 0) return catDiff;
        return a.id - b.id;
      });

      res.status(200).json({
        services: sorted.map((svc) => ({
          id: svc.id,
          category: svc.category,
          name: svc.name,
          description: svc.description,
          price: svc.price,
          durationMinutes: svc.durationMinutes,
          isActive: svc.isActive,
          appointmentsCount: svc._count.appointmentServices,
          barberIds: svc.barberServices.map((bs) => bs.barberId),
        })),
        categories,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/services',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = CREATE_SERVICE_SCHEMA.parse(req.body);

      const created = await prisma.$transaction(async (tx) => {
        const service = await tx.service.create({
          data: {
            category: parsed.category,
            name: parsed.name,
            description: parsed.description,
            price: parsed.price,
            durationMinutes: parsed.durationMinutes,
            isActive: parsed.isActive,
          },
        });

        let targetBarberIds: number[];
        if (parsed.barberIds !== undefined) {
          const uniqueIds = Array.from(new Set(parsed.barberIds));
          if (uniqueIds.length > 0) {
            const existingBarbers = await tx.barber.findMany({
              where: { id: { in: uniqueIds } },
              select: { id: true },
            });
            targetBarberIds = existingBarbers.map((b) => b.id);
          } else {
            targetBarberIds = [];
          }
        } else {
          const activeBarbers = await tx.barber.findMany({
            where: { isActive: true },
            select: { id: true },
          });
          targetBarberIds = activeBarbers.map((b) => b.id);
        }

        if (targetBarberIds.length > 0) {
          await tx.barberService.createMany({
            data: targetBarberIds.map((barberId) => ({
              barberId,
              serviceId: service.id,
            })),
          });
        }

        return { service, barberIds: targetBarberIds };
      });

      res.status(201).json({
        message: 'Услуга добавлена',
        service: {
          ...created.service,
          appointmentsCount: 0,
          barberIds: created.barberIds,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/services/:id',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const serviceId = parsePositiveIntId(
        req.params.id,
        'Некорректный идентификатор услуги'
      );
      const parsed = UPDATE_SERVICE_SCHEMA.parse(req.body);

      const updated = await prisma.$transaction(async (tx) => {
        const existing = await tx.service.findUnique({
          where: { id: serviceId },
        });
        if (!existing) {
          throw new AppError(404, 'Услуга не найдена');
        }

        if (parsed.barberIds !== undefined) {
          const uniqueBarberIds = Array.from(new Set(parsed.barberIds));
          const validBarbers =
            uniqueBarberIds.length > 0
              ? await tx.barber.findMany({
                  where: { id: { in: uniqueBarberIds } },
                  select: { id: true },
                })
              : [];

          await tx.barberService.deleteMany({
            where: { serviceId },
          });

          if (validBarbers.length > 0) {
            await tx.barberService.createMany({
              data: validBarbers.map((b) => ({
                barberId: b.id,
                serviceId,
              })),
            });
          }
        }

        return tx.service.update({
          where: { id: serviceId },
          data: {
            ...(parsed.category !== undefined ? { category: parsed.category } : {}),
            ...(parsed.name !== undefined ? { name: parsed.name } : {}),
            ...(parsed.description !== undefined
              ? { description: parsed.description }
              : {}),
            ...(parsed.price !== undefined ? { price: parsed.price } : {}),
            ...(parsed.durationMinutes !== undefined
              ? { durationMinutes: parsed.durationMinutes }
              : {}),
            ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
          },
          include: {
            barberServices: {
              select: { barberId: true },
            },
            _count: {
              select: { appointmentServices: true },
            },
          },
        });
      });

      res.status(200).json({
        message: 'Услуга обновлена',
        service: {
          id: updated.id,
          category: updated.category,
          name: updated.name,
          description: updated.description,
          price: updated.price,
          durationMinutes: updated.durationMinutes,
          isActive: updated.isActive,
          appointmentsCount: updated._count.appointmentServices,
          barberIds: updated.barberServices.map((bs) => bs.barberId),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/services/:id',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const serviceId = parsePositiveIntId(
        req.params.id,
        'Некорректный идентификатор услуги'
      );

      const existing = await prisma.service.findUnique({
        where: { id: serviceId },
      });
      if (!existing) {
        throw new AppError(404, 'Услуга не найдена');
      }

      const usageCount = await prisma.appointmentService.count({
        where: { serviceId },
      });

      if (usageCount === 0) {
        await prisma.service.delete({
          where: { id: serviceId },
        });
        res.status(200).json({
          deleted: true,
          archived: false,
          message: 'Услуга удалена',
        });
        return;
      }

      await prisma.service.update({
        where: { id: serviceId },
        data: { isActive: false },
      });

      res.status(200).json({
        deleted: false,
        archived: true,
        message:
          'Услуга скрыта из прайс-листа, так как по ней уже есть история визитов',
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
        orderBy: [{ isActive: 'desc' }, { id: 'asc' }],
        include: {
          user: { select: { phone: true } },
          barberServices: { select: { serviceId: true } },
          schedules: { orderBy: { dayOfWeek: 'asc' } },
          reviews: { select: { rating: true } },
        },
      });

      res.status(200).json({
        barbers: barbersRaw.map(serializeAdminBarber),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/barbers',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = CREATE_BARBER_SCHEMA.parse(req.body);
      const uniqueServiceIds = Array.from(new Set(parsed.serviceIds));

      let preparedAccount: { phone: string; passwordHash: string } | null = null;
      if (parsed.account) {
        const normalizedPhone = tryNormalizePhone(parsed.account.phone);
        if (!normalizedPhone) {
          throw new AppError(400, PHONE_VALIDATION_ERROR, {
            'account.phone': [PHONE_VALIDATION_ERROR],
          });
        }
        const passwordHash = await bcrypt.hash(parsed.account.password, 10);
        preparedAccount = { phone: normalizedPhone, passwordHash };
      }

      const created = await prisma.$transaction(async (tx) => {
        let userId: number | null = null;
        if (preparedAccount) {
          const existingUser = await tx.user.findUnique({
            where: { phone: preparedAccount.phone },
            select: { id: true },
          });
          if (existingUser) {
            throw new AppError(
              409,
              'Пользователь с таким номером телефона уже зарегистрирован'
            );
          }

          const createdUser = await tx.user.create({
            data: {
              name: parsed.fullName,
              phone: preparedAccount.phone,
              passwordHash: preparedAccount.passwordHash,
              role: 'BARBER',
            },
          });
          userId = createdUser.id;
        }

        let validServiceIds: number[] = [];
        if (uniqueServiceIds.length > 0) {
          const existingServices = await tx.service.findMany({
            where: { id: { in: uniqueServiceIds } },
            select: { id: true },
          });
          validServiceIds = existingServices.map((s) => s.id);
        }

        return tx.barber.create({
          data: {
            userId,
            fullName: parsed.fullName,
            position: parsed.position,
            bio: parsed.bio,
            photoUrl: parsed.photoUrl || DEFAULT_BARBER_PHOTO,
            isActive: true,
            barberServices: {
              create: validServiceIds.map((serviceId) => ({ serviceId })),
            },
            schedules: {
              create: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
                dayOfWeek,
                isWorking: dayOfWeek < 5,
                startTime: '10:00',
                endTime: '20:00',
              })),
            },
          },
          include: {
            user: { select: { phone: true } },
            barberServices: { select: { serviceId: true } },
            schedules: { orderBy: { dayOfWeek: 'asc' } },
            reviews: { select: { rating: true } },
          },
        });
      });

      res.status(201).json({
        message: 'Мастер добавлен в команду',
        barber: serializeAdminBarber(created),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/barbers/:id',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const barberId = parsePositiveIntId(
        req.params.id,
        'Некорректный идентификатор мастера'
      );
      const parsed = UPDATE_BARBER_SCHEMA.parse(req.body);

      const updated = await prisma.$transaction(async (tx) => {
        const existing = await tx.barber.findUnique({
          where: { id: barberId },
        });
        if (!existing) {
          throw new AppError(404, 'Мастер не найден');
        }

        if (parsed.serviceIds !== undefined) {
          const uniqueIds = Array.from(new Set(parsed.serviceIds));
          const validServices =
            uniqueIds.length > 0
              ? await tx.service.findMany({
                  where: { id: { in: uniqueIds } },
                  select: { id: true },
                })
              : [];

          await tx.barberService.deleteMany({
            where: { barberId },
          });

          if (validServices.length > 0) {
            await tx.barberService.createMany({
              data: validServices.map((s) => ({
                barberId,
                serviceId: s.id,
              })),
            });
          }
        }

        return tx.barber.update({
          where: { id: barberId },
          data: {
            ...(parsed.fullName !== undefined ? { fullName: parsed.fullName } : {}),
            ...(parsed.position !== undefined ? { position: parsed.position } : {}),
            ...(parsed.bio !== undefined ? { bio: parsed.bio } : {}),
            ...(parsed.photoUrl !== undefined
              ? { photoUrl: parsed.photoUrl || DEFAULT_BARBER_PHOTO }
              : {}),
            ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
          },
          include: {
            user: { select: { phone: true } },
            barberServices: { select: { serviceId: true } },
            schedules: { orderBy: { dayOfWeek: 'asc' } },
            reviews: { select: { rating: true } },
          },
        });
      });

      res.status(200).json({
        message: 'Профиль мастера обновлён',
        barber: serializeAdminBarber(updated),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/barbers/:id/schedule',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const barberId = parsePositiveIntId(
        req.params.id,
        'Некорректный идентификатор мастера'
      );
      const { schedules } = UPDATE_SCHEDULE_SCHEMA.parse(req.body);

      const uniqueDays = new Set(schedules.map((s) => s.dayOfWeek));
      if (uniqueDays.size !== 7) {
        throw new AppError(
          400,
          'Необходимо указать все 7 уникальных дней недели'
        );
      }

      for (const item of schedules) {
        if (item.isWorking) {
          const startMin = timeToMinutes(item.startTime);
          const endMin = timeToMinutes(item.endTime);
          if (endMin - startMin < 60) {
            throw new AppError(
              400,
              'Рабочая смена должна составлять не менее 60 минут'
            );
          }
        }
      }

      const existingBarber = await prisma.barber.findUnique({
        where: { id: barberId },
        select: { id: true },
      });
      if (!existingBarber) {
        throw new AppError(404, 'Мастер не найден');
      }

      const savedSchedules = await prisma.$transaction(async (tx) => {
        for (const item of schedules) {
          await tx.barberSchedule.upsert({
            where: {
              barberId_dayOfWeek: {
                barberId,
                dayOfWeek: item.dayOfWeek,
              },
            },
            update: {
              isWorking: item.isWorking,
              startTime: item.startTime,
              endTime: item.endTime,
            },
            create: {
              barberId,
              dayOfWeek: item.dayOfWeek,
              isWorking: item.isWorking,
              startTime: item.startTime,
              endTime: item.endTime,
            },
          });
        }

        return tx.barberSchedule.findMany({
          where: { barberId },
          orderBy: { dayOfWeek: 'asc' },
        });
      });

      const { todayDate } = getLocalDateTimeStrings();
      const scheduleByDow = new Map(savedSchedules.map((s) => [s.dayOfWeek, s]));
      const futureConfirmed = await prisma.appointment.findMany({
        where: {
          barberId,
          date: { gte: todayDate },
          status: 'CONFIRMED',
        },
        select: {
          date: true,
          startTime: true,
          endTime: true,
        },
      });

      const affectedDateSet = new Set<string>();
      let affectedAppointmentsCount = 0;

      for (const appt of futureConfirmed) {
        const dow = getMondayBasedDayFromIsoDate(appt.date);
        const sch = scheduleByDow.get(dow);
        const outsideShift =
          !sch ||
          !sch.isWorking ||
          appt.startTime < sch.startTime ||
          appt.endTime > sch.endTime;

        if (outsideShift) {
          affectedAppointmentsCount += 1;
          affectedDateSet.add(appt.date);
        }
      }

      const affectedDates = Array.from(affectedDateSet).sort();

      res.status(200).json({
        message: 'График работы сохранён',
        schedules: savedSchedules,
        affectedAppointmentsCount,
        affectedDates,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
