import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import type { UserRole } from '../types/express';

interface JwtPayload {
  userId: number;
  role: string;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('Переменная окружения JWT_SECRET не задана');
  }
  return secret;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

async function resolveUserFromAuthHeader(authHeader: string): Promise<Express.Request['user']> {
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError(401, 'Требуется авторизация');
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    throw new AppError(401, 'Требуется авторизация');
  }

  let decoded: JwtPayload;
  try {
    decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;
  } catch {
    throw new AppError(
      401,
      'Сессия истекла или недействительна. Пожалуйста, войдите снова'
    );
  }

  if (!decoded || typeof decoded.userId !== 'number') {
    throw new AppError(401, 'Недействительный токен авторизации');
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
    include: {
      barberProfile: {
        select: { id: true },
      },
    },
  });

  if (!user) {
    throw new AppError(401, 'Пользователь не найден');
  }

  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    role: user.role as UserRole,
    ...(user.barberProfile ? { barberId: user.barberProfile.id } : {}),
  };
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      throw new AppError(401, 'Требуется авторизация');
    }

    req.user = await resolveUserFromAuthHeader(authHeader);
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      next();
      return;
    }

    req.user = await resolveUserFromAuthHeader(authHeader);
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Требуется авторизация'));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(new AppError(403, 'Недостаточно прав для выполнения действия'));
      return;
    }

    next();
  };
}
