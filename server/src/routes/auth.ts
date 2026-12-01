import bcrypt from 'bcryptjs';
import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors';
import { PHONE_VALIDATION_ERROR, tryNormalizePhone } from '../lib/phone';
import { prisma } from '../lib/prisma';
import { requireAuth, signToken } from '../middleware/auth';

const router = Router();

const phoneField = z
  .string({ required_error: 'Укажите номер телефона' })
  .trim()
  .min(1, 'Укажите номер телефона')
  .transform((val, ctx) => {
    const normalized = tryNormalizePhone(val);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: PHONE_VALIDATION_ERROR,
      });
      return z.NEVER;
    }
    return normalized;
  });

const registerSchema = z.object({
  name: z
    .string({ required_error: 'Укажите имя' })
    .trim()
    .min(2, 'Имя должно содержать не менее 2 символов')
    .max(100, 'Имя слишком длинное'),
  phone: phoneField,
  password: z
    .string({ required_error: 'Введите пароль' })
    .min(6, 'Пароль должен содержать не менее 6 символов')
    .max(100, 'Пароль слишком длинный'),
});

const loginSchema = z.object({
  phone: phoneField,
  password: z
    .string({ required_error: 'Введите пароль' })
    .min(1, 'Введите пароль'),
});

router.post(
  '/register',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, phone, password } = registerSchema.parse(req.body);

      const existing = await prisma.user.findUnique({
        where: { phone },
        select: { id: true },
      });

      if (existing) {
        throw new AppError(
          409,
          'Пользователь с таким номером телефона уже зарегистрирован'
        );
      }

      const passwordHash = await bcrypt.hash(password, 10);

      const user = await prisma.user.create({
        data: {
          name,
          phone,
          passwordHash,
          role: 'CLIENT',
        },
        select: {
          id: true,
          name: true,
          phone: true,
          role: true,
        },
      });

      const token = signToken({ userId: user.id, role: user.role });

      res.status(201).json({
        token,
        user,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/login',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { phone, password } = loginSchema.parse(req.body);

      const user = await prisma.user.findUnique({
        where: { phone },
        include: {
          barberProfile: {
            select: { id: true },
          },
        },
      });

      if (!user) {
        throw new AppError(401, 'Неверный номер телефона или пароль');
      }

      const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
      if (!isPasswordValid) {
        throw new AppError(401, 'Неверный номер телефона или пароль');
      }

      const token = signToken({ userId: user.id, role: user.role });

      res.status(200).json({
        token,
        user: {
          id: user.id,
          name: user.name,
          phone: user.phone,
          role: user.role,
          ...(user.barberProfile ? { barberId: user.barberProfile.id } : {}),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/me',
  requireAuth,
  (req: Request, res: Response): void => {
    res.status(200).json({
      user: req.user,
    });
  }
);

export default router;
