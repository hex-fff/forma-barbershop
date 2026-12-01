export type Role = 'CLIENT' | 'BARBER' | 'ADMIN';

export type AppointmentStatus = 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

export type GalleryCategory = 'HAIRCUT' | 'INTERIOR';

export type SlotPeriod = 'morning' | 'afternoon' | 'evening';

export interface User {
  id: number;
  name: string;
  phone: string;
  role: Role;
  barberId?: number;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface BarberSchedule {
  id?: number;
  barberId?: number;
  dayOfWeek: number;
  isWorking: boolean;
  startTime: string;
  endTime: string;
}

export interface Service {
  id: number;
  category: string;
  name: string;
  description: string;
  price: number;
  durationMinutes: number;
  isActive: boolean;
}

export interface BarberServiceSummary {
  id: number;
  name: string;
  category: string;
  price: number;
  durationMinutes: number;
}

export interface BarberReviewItem {
  id: number;
  rating: number;
  comment: string;
  createdAt: string;
  clientName: string;
}

export interface Barber {
  id: number;
  userId?: number | null;
  fullName: string;
  position: string;
  bio: string;
  photoUrl: string;
  isActive: boolean;
  rating: number | null;
  reviewCount: number;
  services: BarberServiceSummary[];
  workingDays: number[];
}

export interface BarberDetails extends Barber {
  schedules: BarberSchedule[];
  reviews: BarberReviewItem[];
}

export interface AppointmentServiceItem {
  id: number;
  appointmentId: number;
  serviceId: number;
  priceAtBooking: number;
  durationAtBooking: number;
  name: string;
  category: string;
}

export interface Review {
  id: number;
  appointmentId?: number;
  clientId?: number;
  barberId?: number;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Appointment {
  id: number;
  clientId: number | null;
  clientName: string;
  clientPhone: string;
  barberId: number;
  date: string;
  startTime: string;
  endTime: string;
  totalPrice: number;
  totalDuration: number;
  status: AppointmentStatus;
  createdBy: 'CLIENT' | 'ADMIN';
  notes: string;
  createdAt: string;
  barber: {
    id: number;
    fullName: string;
    position: string;
    photoUrl: string;
    isActive?: boolean;
  };
  services: AppointmentServiceItem[];
  review: Review | null;
  canCancel: boolean;
  canReview: boolean;
  wasAnyBarber?: boolean;
}

export interface MyAppointmentsResponse {
  upcoming: Appointment[];
  past: Appointment[];
}

export interface GalleryItem {
  id: number;
  imageUrl: string;
  caption: string;
  category: GalleryCategory;
}

export interface AdminOverviewStats {
  activeServices: number;
  activeBarbers: number;
  todayAppointments: number;
  todayConfirmed?: number;
  todayCompleted?: number;
  totalReviews: number;
}

export interface AdminScheduleBarber {
  id: number;
  fullName: string;
  position: string;
  photoUrl: string;
  isActive: boolean;
  schedules: BarberSchedule[];
}

export interface AdminAppointmentsResponse {
  view: 'day' | 'week';
  date: string;
  rangeStart: string;
  rangeEnd: string;
  todayDate: string;
  barbers: AdminScheduleBarber[];
  appointments: Appointment[];
}

export interface AdminService extends Service {
  appointmentsCount: number;
  barberIds: number[];
}

export interface AdminServicesResponse {
  services: AdminService[];
  categories: string[];
}

export interface AdminBarber {
  id: number;
  userId: number | null;
  fullName: string;
  position: string;
  bio: string;
  photoUrl: string;
  isActive: boolean;
  userPhone: string | null;
  rating: number | null;
  reviewCount: number;
  serviceIds: number[];
  schedules: BarberSchedule[];
}

export interface AdminBarbersResponse {
  barbers: AdminBarber[];
}

export interface BarberTodayResponse {
  date: string;
  todayDate: string;
  barber: {
    id: number;
    fullName: string;
    position: string;
    photoUrl: string;
  };
  shift: {
    isWorking: boolean;
    startTime: string;
    endTime: string;
  };
  summary: {
    total: number;
    confirmed: number;
    completed: number;
    noShow: number;
    cancelled: number;
  };
  appointments: Appointment[];
}

export interface AvailableSlot {
  time: string;
  endTime: string;
  availableBarberIds: number[];
  period: SlotPeriod;
}

export interface AvailableSlotsResponse {
  date: string;
  totalDuration: number;
  totalPrice: number;
  slots: AvailableSlot[];
  reason?: string;
}

export interface AvailableDaySummary {
  date: string;
  dayOfWeek: number;
  hasSlots: boolean;
  slotsCount: number;
}

export interface AvailableDaysResponse {
  days: AvailableDaySummary[];
  nearestAvailableDate: string | null;
  todayDate: string;
}

export interface CreateAppointmentResponse {
  message: string;
  appointment: Appointment;
}
