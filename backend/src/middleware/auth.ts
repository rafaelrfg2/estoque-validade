import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from './errorHandler';

export interface TokenPayload {
  id: number;
  nome: string;
  email: string;
  perfil: 'ADMINISTRADOR' | 'USUARIO';
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

export function authMiddleware(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header) throw new AppError('Token nao informado.', 401);

  const [, token] = header.split(' ');
  if (!token) throw new AppError('Token mal formatado.', 401);

  try {
    const payload = jwt.verify(token, env.jwtSecret) as TokenPayload;
    req.user = payload;
    return next();
  } catch {
    throw new AppError('Token invalido ou expirado.', 401);
  }
}

export function somenteAdministrador(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.perfil !== 'ADMINISTRADOR') {
    throw new AppError('Acao permitida apenas para administradores.', 403);
  }
  return next();
}
