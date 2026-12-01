export type UserRole = 'CLIENT' | 'BARBER' | 'ADMIN';

export interface AuthUser {
  id: number;
  name: string;
  phone: string;
  role: UserRole;
  barberId?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
