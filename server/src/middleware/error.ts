import { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../lib/errors';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      message: err.message,
      ...(err.details ? { errors: err.details } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || 'form';
      if (!fieldErrors[key]) {
        fieldErrors[key] = [];
      }
      fieldErrors[key].push(issue.message);
    }

    res.status(400).json({
      message: err.issues[0]?.message || 'Ошибка валидации данных',
      errors: fieldErrors,
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({
        message: 'Запись с такими данными уже существует',
      });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({
        message: 'Запрашиваемая запись не найдена',
      });
      return;
    }
    if (err.code === 'P2034') {
      res.status(409).json({
        message: 'Слот обновился в этот же момент. Пожалуйста, попробуйте ещё раз',
      });
      return;
    }
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      message: 'Некорректный формат JSON в теле запроса',
    });
    return;
  }

  console.error('Необработанная ошибка сервера:', err);
  res.status(500).json({
    message: 'Внутренняя ошибка сервера. Попробуйте позже',
  });
}
