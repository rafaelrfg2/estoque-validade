import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { authMiddleware, somenteAdministrador } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const configs = await prisma.configuracao.findMany();
    const mapa = Object.fromEntries(configs.map((c: { chave: string; valor: string }) => [c.chave, c.valor]));
    res.json(mapa);
  }),
);

const schema = z.record(z.string(), z.union([z.string(), z.number(), z.boolean()]));

router.put(
  '/',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    const data = schema.parse(req.body);
    await prisma.$transaction(
      Object.entries(data).map(([chave, valor]) =>
        prisma.configuracao.upsert({
          where: { chave },
          update: { valor: String(valor) },
          create: { chave, valor: String(valor) },
        }),
      ),
    );
    const configs = await prisma.configuracao.findMany();
    res.json(Object.fromEntries(configs.map((c: { chave: string; valor: string }) => [c.chave, c.valor])));
  }),
);

export default router;
