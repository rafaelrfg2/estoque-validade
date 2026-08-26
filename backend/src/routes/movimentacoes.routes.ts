import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { authMiddleware } from '../middleware/auth';
import {
  registrarAjuste,
  registrarEntrada,
  registrarSaidaFEFO,
  registrarTransferencia,
} from '../services/estoqueService';

const router = Router();
router.use(authMiddleware);

// GET /movimentacoes - historico completo, com filtros (auditoria: nunca apagado)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { produtoId, tipo, usuarioId, dataInicio, dataFim } = req.query as Record<string, string>;
    const where: any = {};
    if (produtoId) where.produtoId = Number(produtoId);
    if (tipo) where.tipo = tipo;
    if (usuarioId) where.usuarioId = Number(usuarioId);
    if (dataInicio || dataFim) {
      where.data = {};
      if (dataInicio) where.data.gte = new Date(dataInicio);
      if (dataFim) where.data.lte = new Date(dataFim);
    }

    const movimentacoes = await prisma.movimentacao.findMany({
      where,
      include: { produto: true, lote: true, usuario: { select: { id: true, nome: true } } },
      orderBy: { data: 'desc' },
      take: 500,
    });
    res.json(movimentacoes);
  }),
);

router.post(
  '/entrada',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      produtoId: z.number().int(),
      quantidade: z.number().int().positive(),
      numeroLote: z.string().optional(),
      dataEntrada: z.coerce.date().default(() => new Date()),
      dataValidade: z.coerce.date(),
      localId: z.number().int().optional(),
      observacao: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const lote = await registrarEntrada({ ...data, usuarioId: req.user?.id });
    res.status(201).json(lote);
  }),
);

router.post(
  '/saida',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      produtoId: z.number().int(),
      quantidade: z.number().int().positive(),
      motivo: z.string().optional(),
      observacao: z.string().optional(),
      permitirEstoqueNegativo: z.boolean().optional(),
    });
    const data = schema.parse(req.body);

    let permitir = data.permitirEstoqueNegativo ?? false;
    if (!permitir) {
      const config = await prisma.configuracao.findUnique({ where: { chave: 'permitir_estoque_negativo' } });
      permitir = config?.valor === 'true';
    }

    const resultado = await registrarSaidaFEFO({ ...data, usuarioId: req.user?.id, permitirEstoqueNegativo: permitir });
    res.status(201).json(resultado);
  }),
);

router.post(
  '/ajuste',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      produtoId: z.number().int(),
      loteId: z.number().int().optional(),
      quantidade: z.number().int(),
      motivo: z.string().optional(),
      observacao: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const mov = await registrarAjuste({ ...data, usuarioId: req.user?.id });
    res.status(201).json(mov);
  }),
);

router.post(
  '/transferencia',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      produtoId: z.number().int(),
      loteId: z.number().int(),
      novoLocalId: z.number().int(),
      observacao: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const mov = await registrarTransferencia({ ...data, usuarioId: req.user?.id });
    res.status(201).json(mov);
  }),
);

export default router;
