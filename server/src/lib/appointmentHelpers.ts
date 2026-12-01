import { Prisma } from '@prisma/client';

export const APPOINTMENT_INCLUDE = {
  barber: {
    select: {
      id: true,
      fullName: true,
      position: true,
      photoUrl: true,
      isActive: true,
    },
  },
  services: {
    orderBy: { id: 'asc' },
    include: {
      service: {
        select: {
          id: true,
          name: true,
          category: true,
        },
      },
    },
  },
  review: {
    select: {
      id: true,
      rating: true,
      comment: true,
      createdAt: true,
    },
  },
} satisfies Prisma.AppointmentInclude;

export type AppointmentWithRelations = Prisma.AppointmentGetPayload<{
  include: typeof APPOINTMENT_INCLUDE;
}>;

export function isAppointmentUpcoming(
  status: string,
  date: string,
  endTime: string,
  todayDate: string,
  currentTime: string
): boolean {
  if (status !== 'CONFIRMED') return false;
  if (date > todayDate) return true;
  if (date < todayDate) return false;
  return endTime >= currentTime;
}

export function compareAppointmentsAsc(
  a: { date: string; startTime: string; id: number },
  b: { date: string; startTime: string; id: number }
): number {
  const dateDiff = a.date.localeCompare(b.date);
  if (dateDiff !== 0) return dateDiff;
  const timeDiff = a.startTime.localeCompare(b.startTime);
  if (timeDiff !== 0) return timeDiff;
  return a.id - b.id;
}

export function formatAppointmentDto(
  appt: AppointmentWithRelations,
  todayDate: string,
  currentTime: string
) {
  const upcomingFlag = isAppointmentUpcoming(
    appt.status,
    appt.date,
    appt.endTime,
    todayDate,
    currentTime
  );

  return {
    id: appt.id,
    clientId: appt.clientId,
    clientName: appt.clientName,
    clientPhone: appt.clientPhone,
    barberId: appt.barberId,
    date: appt.date,
    startTime: appt.startTime,
    endTime: appt.endTime,
    totalPrice: appt.totalPrice,
    totalDuration: appt.totalDuration,
    status: appt.status,
    createdBy: appt.createdBy,
    notes: appt.notes,
    createdAt: appt.createdAt.toISOString(),
    barber: appt.barber,
    services: appt.services.map((item) => ({
      id: item.id,
      appointmentId: item.appointmentId,
      serviceId: item.serviceId,
      priceAtBooking: item.priceAtBooking,
      durationAtBooking: item.durationAtBooking,
      name: item.service.name,
      category: item.service.category,
    })),
    review: appt.review
      ? {
          id: appt.review.id,
          rating: appt.review.rating,
          comment: appt.review.comment,
          createdAt: appt.review.createdAt.toISOString(),
        }
      : null,
    canCancel: upcomingFlag,
    canReview: appt.status === 'COMPLETED' && appt.review === null,
  };
}
