import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  APPOINTMENT_INCLUDE,
  compareAppointmentsAsc,
  formatAppointmentDto,
  isAppointmentUpcoming,
} from '../lib/appointmentHelpers';
import {
  getLocalDateTimeStrings,
  parseIsoDateParts,
  parsePositiveIntId,
} from '../lib/domain';
import { AppError } from '../lib/errors';
import { PHONE_VALIDATION_ERROR, tryNormalizePhone } from '../lib/phone';
import { prisma } from '../lib/prisma';
import { getAvailableSlots, loadActiveServicesSummary } from '../lib/slots';
import { optionalAuth, requireAuth } from '../middleware/auth';

const router = Router();

const createAppointmentSchema = z.object({
  serviceIds: z
    .array(
      z
        .number({
          invalid_type_error: 'Идентификатор услуги должен быть числом',
        })
        .int('Некорректный идентификатор услуги')
        .positive('Некорректный идентификатор услуги'),
      { required_error: 'Выберите хотя бы одну услугу' }
    )
    .min(1, 'Выберите хотя бы одну услугу'),
  barberId: z
    .union([
      z
        .number({
          invalid_type_error: 'Идентификатор мастера должен быть числом',
        })
        .int('Некорректный идентификатор мастера')
        .positive('Некорректный идентификатор мастера'),
      z.null(),
    ])
    .optional(),
  date: z
    .string({ required_error: 'Укажите дату визита' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Укажите дату в формате ГГГГ-ММ-ДД'),
  startTime: z
    .string({ required_error: 'Укажите время визита' })
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Укажите время в формате ЧЧ:ММ'),
  clientName: z.string().trim().optional(),
  clientPhone: z.string().trim().optional(),
  notes: z
    .string()
    .trim()
    .max(500, 'Пожелания не должны превышать 500 символов')
    .optional(),
});

function resolveClientContact(
  user: Express.Request['user'] | undefined,
  rawName?: string,
  rawPhone?: string
): { clientId: number | null; clientName: string; clientPhone: string } {
  const fieldErrors: Record<string, string[]> = {};
  const trimmedName = rawName?.trim() ?? '';
  const trimmedPhone = rawPhone?.trim() ?? '';

  if (user) {
    let finalName = user.name;
    if (trimmedName) {
      if (trimmedName.length < 2 || trimmedName.length > 100) {
        fieldErrors.clientName = ['Имя должно содержать от 2 до 100 символов'];
      } else {
        finalName = trimmedName;
      }
    }

    let finalPhone = user.phone;
    if (trimmedPhone) {
      const normalized = tryNormalizePhone(trimmedPhone);
      if (!normalized) {
        fieldErrors.clientPhone = [PHONE_VALIDATION_ERROR];
      } else {
        finalPhone = normalized;
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      const firstMessage =
        fieldErrors.clientName?.[0] ??
        fieldErrors.clientPhone?.[0] ??
        'Проверьте контактные данные';
      throw new AppError(400, firstMessage, fieldErrors);
    }

    return {
      clientId: user.id,
      clientName: finalName,
      clientPhone: finalPhone,
    };
  }

  if (trimmedName.length < 2 || trimmedName.length > 100) {
    fieldErrors.clientName = ['Укажите имя (от 2 до 100 символов)'];
  }

  const normalizedPhone = tryNormalizePhone(trimmedPhone);
  if (!normalizedPhone) {
    fieldErrors.clientPhone = [PHONE_VALIDATION_ERROR];
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstMessage =
      fieldErrors.clientName?.[0] ??
      fieldErrors.clientPhone?.[0] ??
      'Заполните имя и номер телефона';
    throw new AppError(400, firstMessage, fieldErrors);
  }

  return {
    clientId: null,
    clientName: trimmedName,
    clientPhone: normalizedPhone!,
  };
}

router.post(
  '/',
  optionalAuth,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = createAppointmentSchema.parse(req.body);
      parseIsoDateParts(parsed.date);

      const { clientId, clientName, clientPhone } = resolveClientContact(
        req.user,
        parsed.clientName,
        parsed.clientPhone
      );

      const requestedBarberId = parsed.barberId ?? null;
      const notes = parsed.notes?.trim() ?? '';
      const { todayDate, currentTime } = getLocalDateTimeStrings();

      if (parsed.date < todayDate) {
        throw new AppError(400, 'Нельзя записаться на прошедшую дату');
      }

      const created = await prisma.$transaction(async (tx) => {
        const availability = await getAvailableSlots({
          date: parsed.date,
          serviceIds: parsed.serviceIds,
          barberId: requestedBarberId,
          tx,
        });

        const matchedSlot = availability.slots.find(
          (slot) => slot.time === parsed.startTime
        );

        if (!matchedSlot || matchedSlot.availableBarberIds.length === 0) {
          throw new AppError(
            409,
            'К сожалению, выбранное время уже занято. Пожалуйста, выберите другой слот'
          );
        }

        let assignedBarberId: number;
        if (requestedBarberId !== null) {
          assignedBarberId = requestedBarberId;
        } else {
          const loadCounts = await tx.appointment.groupBy({
            by: ['barberId'],
            where: {
              date: parsed.date,
              barberId: { in: matchedSlot.availableBarberIds },
              status: { not: 'CANCELLED' },
            },
            _count: { _all: true },
          });

          const countByBarber = new Map<number, number>(
            loadCounts.map((item) => [item.barberId, item._count._all])
          );

          const sortedBarbers = [...matchedSlot.availableBarberIds].sort(
            (a, b) => {
              const diff = (countByBarber.get(a) ?? 0) - (countByBarber.get(b) ?? 0);
              return diff !== 0 ? diff : a - b;
            }
          );
          assignedBarberId = sortedBarbers[0];
        }

        const { services: orderedServices, totalDuration, totalPrice } =
          await loadActiveServicesSummary(tx, parsed.serviceIds);

        return tx.appointment.create({
          data: {
            clientId,
            clientName,
            clientPhone,
            barberId: assignedBarberId,
            date: parsed.date,
            startTime: parsed.startTime,
            endTime: matchedSlot.endTime,
            totalPrice,
            totalDuration,
            status: 'CONFIRMED',
            createdBy: 'CLIENT',
            notes,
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
        message: 'Вы успешно записаны!',
        appointment: {
          ...formatAppointmentDto(created, todayDate, currentTime),
          wasAnyBarber: requestedBarberId === null,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/my',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user!;
      const { todayDate, currentTime } = getLocalDateTimeStrings();

      const appointments = await prisma.appointment.findMany({
        where: {
          OR: [{ clientId: user.id }, { clientPhone: user.phone }],
        },
        include: APPOINTMENT_INCLUDE,
      });

      const mapped = appointments.map((appt) => ({
        raw: appt,
        upcomingFlag: isAppointmentUpcoming(
          appt.status,
          appt.date,
          appt.endTime,
          todayDate,
          currentTime
        ),
        dto: formatAppointmentDto(appt, todayDate, currentTime),
      }));

      const upcoming = mapped
        .filter((m) => m.upcomingFlag)
        .sort((a, b) => compareAppointmentsAsc(a.raw, b.raw))
        .map((m) => m.dto);

      const past = mapped
        .filter((m) => !m.upcomingFlag)
        .sort((a, b) => compareAppointmentsAsc(b.raw, a.raw))
        .map((m) => m.dto);

      res.status(200).json({
        upcoming,
        past,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id/cancel',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user!;
      const appointmentId = parsePositiveIntId(
        req.params.id,
        'Некорректный идентификатор записи'
      );

      const appointment = await prisma.appointment.findUnique({
        where: { id: appointmentId },
      });

      if (!appointment) {
        throw new AppError(404, 'Запись не найдена');
      }

      const isOwner =
        appointment.clientId === user.id || appointment.clientPhone === user.phone;
      if (!isOwner) {
        throw new AppError(403, 'Вы можете отменять только свои записи');
      }

      if (appointment.status !== 'CONFIRMED') {
        throw new AppError(400, 'Эту запись уже нельзя отменить');
      }

      const { todayDate, currentTime } = getLocalDateTimeStrings();
      const isInPast =
        appointment.date < todayDate ||
        (appointment.date === todayDate && appointment.endTime < currentTime);

      if (isInPast) {
        throw new AppError(400, 'Нельзя отменить прошедшую запись');
      }

      const updated = await prisma.appointment.update({
        where: { id: appointmentId },
        data: { status: 'CANCELLED' },
        include: APPOINTMENT_INCLUDE,
      });

      res.status(200).json({
        message: 'Запись успешно отменена',
        appointment: formatAppointmentDto(updated, todayDate, currentTime),
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
