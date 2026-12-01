import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  APPOINTMENT_INCLUDE,
  formatAppointmentDto,
} from '../lib/appointmentHelpers';
import {
  getLocalDateTimeStrings,
  getMondayBasedDayFromIsoDate,
  parseIsoDateParts,
  parsePositiveIntId,
} from '../lib/domain';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();

router.use(requireAuth, requireRole('BARBER'));

router.use(async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  try {
    const barberId = req.user?.barberId;
    if (!barberId) {
      throw new AppError(404, 'Профиль мастера не привязан к аккаунту');
    }

    const barber = await prisma.barber.findUnique({
      where: { id: barberId },
      select: { id: true, isActive: true },
    });

    if (!barber) {
      throw new AppError(404, 'Профиль мастера не найден');
    }

    if (!barber.isActive) {
      throw new AppError(403, 'Доступ к кабинету мастера приостановлен');
    }

    next();
  } catch (err) {
    next(err);
  }
});

const barberQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Укажите дату в формате ГГГГ-ММ-ДД')
    .optional(),
});

const updateStatusSchema = z.object({
  status: z.enum(['COMPLETED', 'NO_SHOW', 'CONFIRMED'], {
    message: 'Недопустимый статус визита',
  }),
});

router.get(
  '/appointments/today',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const barberId = req.user?.barberId;
      if (!barberId) {
        throw new AppError(404, 'Профиль мастера не привязан к аккаунту');
      }

      const query = barberQuerySchema.parse(req.query);
      const { todayDate, currentTime } = getLocalDateTimeStrings();
      const targetDate = query.date ?? todayDate;
      parseIsoDateParts(targetDate);

      const dayOfWeek = getMondayBasedDayFromIsoDate(targetDate);

      const barber = await prisma.barber.findUnique({
        where: { id: barberId },
        include: {
          schedules: {
            where: { dayOfWeek },
          },
        },
      });

      if (!barber) {
        throw new AppError(404, 'Профиль мастера не найден');
      }

      const appointmentsRaw = await prisma.appointment.findMany({
        where: {
          barberId,
          date: targetDate,
        },
        orderBy: [{ startTime: 'asc' }, { id: 'asc' }],
        include: APPOINTMENT_INCLUDE,
      });

      const daySchedule = barber.schedules[0];
      const shift = daySchedule
        ? {
            isWorking: daySchedule.isWorking,
            startTime: daySchedule.startTime,
            endTime: daySchedule.endTime,
          }
        : {
            isWorking: false,
            startTime: '10:00',
            endTime: '20:00',
          };

      let confirmed = 0;
      let completed = 0;
      let noShow = 0;
      let cancelled = 0;

      for (const appt of appointmentsRaw) {
        if (appt.status === 'CONFIRMED') confirmed += 1;
        else if (appt.status === 'COMPLETED') completed += 1;
        else if (appt.status === 'NO_SHOW') noShow += 1;
        else if (appt.status === 'CANCELLED') cancelled += 1;
      }

      res.status(200).json({
        date: targetDate,
        todayDate,
        barber: {
          id: barber.id,
          fullName: barber.fullName,
          position: barber.position,
          photoUrl: barber.photoUrl,
        },
        shift,
        summary: {
          total: appointmentsRaw.length,
          confirmed,
          completed,
          noShow,
          cancelled,
        },
        appointments: appointmentsRaw.map((appt) =>
          formatAppointmentDto(appt, todayDate, currentTime)
        ),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/appointments/:id/status',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const barberId = req.user?.barberId;
      if (!barberId) {
        throw new AppError(404, 'Профиль мастера не привязан к аккаунту');
      }

      const appointmentId = parsePositiveIntId(
        req.params.id,
        'Некорректный идентификатор записи'
      );
      const { status } = updateStatusSchema.parse(req.body);

      const existing = await prisma.appointment.findUnique({
        where: { id: appointmentId },
        include: {
          review: { select: { id: true } },
        },
      });

      if (!existing) {
        throw new AppError(404, 'Запись не найдена');
      }

      if (existing.barberId !== barberId) {
        throw new AppError(403, 'Вы можете управлять только своими записями');
      }

      if (existing.status === 'CANCELLED') {
        throw new AppError(400, 'Отменённую запись нельзя изменить');
      }

      if (
        existing.status === 'COMPLETED' &&
        status !== 'COMPLETED' &&
        existing.review !== null
      ) {
        throw new AppError(400, 'По этому визиту уже оставлен отзыв');
      }

      const { todayDate, currentTime } = getLocalDateTimeStrings();

      const updated = await prisma.appointment.update({
        where: { id: appointmentId },
        data: { status },
        include: APPOINTMENT_INCLUDE,
      });

      res.status(200).json({
        message: 'Статус визита обновлён',
        appointment: formatAppointmentDto(updated, todayDate, currentTime),
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
