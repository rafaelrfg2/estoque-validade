import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { authMiddleware, somenteAdministrador } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// ---------- Categorias ----------
router.get(
  '/categorias',
  asyncHandler(async (_req, res) => {
    res.json(await prisma.categoria.findMany({ orderBy: { nome: 'asc' } }));
  }),
);

router.post(
  '/categorias',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    const data = z.object({ nome: z.string().min(2) }).parse(req.body);
    res.status(201).json(await prisma.categoria.create({ data }));
  }),
);

router.patch(
  '/categorias/:id',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    const data = z.object({ nome: z.string().min(2).optional(), ativo: z.boolean().optional() }).parse(req.body);
    res.json(await prisma.categoria.update({ where: { id: Number(req.params.id) }, data }));
  }),
);

router.delete(
  '/categorias/:id',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    // Preferir desativacao a exclusao definitiva, conforme regra de negocio
    await prisma.categoria.update({ where: { id: Number(req.params.id) }, data: { ativo: false } });
    res.status(204).send();
  }),
);

router.patch(
  '/categorias/:id/reativar',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    const categoria = await prisma.categoria.update({ where: { id: Number(req.params.id) }, data: { ativo: true } });
    res.json(categoria);
  }),
);

// ---------- Unidades de medida ----------
router.get(
  '/unidades',
  asyncHandler(async (_req, res) => {
    res.json(await prisma.unidade.findMany({ orderBy: { nome: 'asc' } }));
  }),
);

router.post(
  '/unidades',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    const data = z.object({ nome: z.string().min(1), sigla: z.string().min(1).max(10) }).parse(req.body);
    res.status(201).json(await prisma.unidade.create({ data }));
  }),
);

router.patch(
  '/unidades/:id',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    const data = z
      .object({ nome: z.string().min(1).optional(), sigla: z.string().min(1).max(10).optional(), ativo: z.boolean().optional() })
      .parse(req.body);
    res.json(await prisma.unidade.update({ where: { id: Number(req.params.id) }, data }));
  }),
);

router.delete(
  '/unidades/:id',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    await prisma.unidade.update({ where: { id: Number(req.params.id) }, data: { ativo: false } });
    res.status(204).send();
  }),
);

router.patch(
  '/unidades/:id/reativar',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    const unidade = await prisma.unidade.update({ where: { id: Number(req.params.id) }, data: { ativo: true } });
    res.json(unidade);
  }),
);

// ---------- Locais de armazenamento ----------
router.get(
  '/locais',
  asyncHandler(async (_req, res) => {
    res.json(await prisma.local.findMany({ orderBy: { nome: 'asc' } }));
  }),
);

router.post(
  '/locais',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    const data = z.object({ nome: z.string().min(1), descricao: z.string().optional() }).parse(req.body);
    res.status(201).json(await prisma.local.create({ data }));
  }),
);

router.patch(
  '/locais/:id',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    const data = z
      .object({ nome: z.string().min(1).optional(), descricao: z.string().optional(), ativo: z.boolean().optional() })
      .parse(req.body);
    res.json(await prisma.local.update({ where: { id: Number(req.params.id) }, data }));
  }),
);

router.delete(
  '/locais/:id',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    await prisma.local.update({ where: { id: Number(req.params.id) }, data: { ativo: false } });
    res.status(204).send();
  }),
);

router.patch(
  '/locais/:id/reativar',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    const local = await prisma.local.update({ where: { id: Number(req.params.id) }, data: { ativo: true } });
    res.json(local);
  }),
);

export default router;
