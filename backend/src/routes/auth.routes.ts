import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { asyncHandler } from '../utils/asyncHandler';
import { comparePassword, hashPassword } from '../utils/password';
import { AppError } from '../middleware/errorHandler';
import { authMiddleware, somenteAdministrador } from '../middleware/auth';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  senha: z.string().min(1),
});

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, senha } = loginSchema.parse(req.body);

    const usuario = await prisma.usuario.findUnique({ where: { email } });
    if (!usuario || !usuario.ativo) throw new AppError('Credenciais invalidas.', 401);

    const senhaValida = await comparePassword(senha, usuario.senhaHash);
    if (!senhaValida) throw new AppError('Credenciais invalidas.', 401);

    const payload = { id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil };
    const token = jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn as any });

    res.json({ token, usuario: payload });
  }),
);

router.get(
  '/me',
  authMiddleware,
  asyncHandler(async (req, res) => {
    res.json({ usuario: req.user });
  }),
);

// Qualquer usuario logado pode trocar a PROPRIA senha (precisa confirmar a senha atual)
const trocarSenhaSchema = z.object({
  senhaAtual: z.string().min(1),
  novaSenha: z.string().min(6),
});

router.patch(
  '/me/senha',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const { senhaAtual, novaSenha } = trocarSenhaSchema.parse(req.body);

    const usuario = await prisma.usuario.findUnique({ where: { id: req.user!.id } });
    if (!usuario) throw new AppError('Usuario nao encontrado.', 404);

    const senhaValida = await comparePassword(senhaAtual, usuario.senhaHash);
    if (!senhaValida) throw new AppError('Senha atual incorreta.', 401);

    const senhaHash = await hashPassword(novaSenha);
    await prisma.usuario.update({ where: { id: usuario.id }, data: { senhaHash } });

    res.json({ message: 'Senha atualizada com sucesso.' });
  }),
);

// Somente administradores podem criar novos usuarios
const criarUsuarioSchema = z.object({
  nome: z.string().min(2),
  email: z.string().email(),
  senha: z.string().min(6),
  perfil: z.enum(['ADMINISTRADOR', 'USUARIO']).default('USUARIO'),
});

router.post(
  '/usuarios',
  authMiddleware,
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    const data = criarUsuarioSchema.parse(req.body);
    const existente = await prisma.usuario.findUnique({ where: { email: data.email } });
    if (existente) throw new AppError('Ja existe um usuario com este e-mail.', 409);

    const senhaHash = await hashPassword(data.senha);
    const usuario = await prisma.usuario.create({
      data: { nome: data.nome, email: data.email, senhaHash, perfil: data.perfil },
      select: { id: true, nome: true, email: true, perfil: true, ativo: true, createdAt: true },
    });
    res.status(201).json(usuario);
  }),
);

router.get(
  '/usuarios',
  authMiddleware,
  somenteAdministrador,
  asyncHandler(async (_req, res) => {
    const usuarios = await prisma.usuario.findMany({
      select: { id: true, nome: true, email: true, perfil: true, ativo: true, createdAt: true },
      orderBy: { nome: 'asc' },
    });
    res.json(usuarios);
  }),
);

router.patch(
  '/usuarios/:id',
  authMiddleware,
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const schema = z.object({
      nome: z.string().min(2).optional(),
      perfil: z.enum(['ADMINISTRADOR', 'USUARIO']).optional(),
      ativo: z.boolean().optional(),
      senha: z.string().min(6).optional(),
    });
    const data = schema.parse(req.body);
    const updateData: Record<string, unknown> = { ...data };
    delete updateData.senha;
    if (data.senha) updateData.senhaHash = await hashPassword(data.senha);

    const usuario = await prisma.usuario.update({
      where: { id },
      data: updateData,
      select: { id: true, nome: true, email: true, perfil: true, ativo: true },
    });
    res.json(usuario);
  }),
);

export default router;
