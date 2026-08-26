import { Router } from 'express';
import { z } from 'zod';
import { StatusLote } from '@prisma/client';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { authMiddleware } from '../middleware/auth';
import { registrarEntrada, registrarEntradaIndividual } from '../services/estoqueService';
import {
  calcularDiasRestantes,
  classificarStatusValidade,
  enriquecerLote,
  obterLimitesValidade,
} from '../services/validadeService';

const router = Router();
router.use(authMiddleware);

// GET /lotes - "Controle de Validades": todos os produtos com suas respectivas validades
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const {
      filtro, // todos | vencidos | vence_hoje | vence_7 | vence_30 | vence_60 | validos
      produtoId,
      categoriaId,
      loteNumero,
      localId,
      unidadeId,
      ordenar, // validade_asc | validade_desc | produto | quantidade | dias_restantes
    } = req.query as Record<string, string>;

    const where: any = {};
    if (produtoId) where.produtoId = Number(produtoId);
    if (loteNumero) where.numeroLote = { contains: loteNumero, mode: 'insensitive' };
    if (localId) where.localId = Number(localId);
    if (categoriaId) where.produto = { categoriaId: Number(categoriaId) };
    if (unidadeId) where.produto = { ...(where.produto ?? {}), unidadeId: Number(unidadeId) };

    const lotes = await prisma.lote.findMany({
      where,
      include: { produto: { include: { categoria: true, unidade: true } }, local: true },
    });

    const limites = await obterLimitesValidade();
    let enriquecidos = lotes.map((l: (typeof lotes)[number]) => enriquecerLote(l, limites));

    if (filtro && filtro !== 'todos') {
      enriquecidos = enriquecidos.filter((l: (typeof enriquecidos)[number]) => {
        switch (filtro) {
          case 'vencidos':
            return l.statusValidade === 'VENCIDO';
          case 'vence_hoje':
            return l.statusValidade === 'VENCE_HOJE';
          case 'vence_7':
            return l.diasRestantes >= 0 && l.diasRestantes <= 7;
          case 'vence_30':
            return l.diasRestantes >= 0 && l.diasRestantes <= 30;
          case 'vence_60':
            return l.diasRestantes >= 0 && l.diasRestantes <= 60;
          case 'validos':
            return l.statusValidade === 'VALIDO';
          default:
            return true;
        }
      });
    }

    switch (ordenar) {
      case 'validade_desc':
        enriquecidos.sort((a: (typeof enriquecidos)[number], b: (typeof enriquecidos)[number]) => b.dataValidade.getTime() - a.dataValidade.getTime());
        break;
      case 'produto':
        enriquecidos.sort((a: (typeof enriquecidos)[number], b: (typeof enriquecidos)[number]) => a.produto.nome.localeCompare(b.produto.nome));
        break;
      case 'quantidade':
        enriquecidos.sort((a: (typeof enriquecidos)[number], b: (typeof enriquecidos)[number]) => b.quantidade - a.quantidade);
        break;
      case 'dias_restantes':
        enriquecidos.sort((a: (typeof enriquecidos)[number], b: (typeof enriquecidos)[number]) => a.diasRestantes - b.diasRestantes);
        break;
      case 'validade_asc':
      default:
        enriquecidos.sort((a: (typeof enriquecidos)[number], b: (typeof enriquecidos)[number]) => a.dataValidade.getTime() - b.dataValidade.getTime());
    }

    res.json(enriquecidos);
  }),
);

// GET /lotes/alertas - itens mais criticos para o dashboard
router.get(
  '/alertas',
  asyncHandler(async (_req, res) => {
    const limites = await obterLimitesValidade();
    const lotes = await prisma.lote.findMany({
      where: { status: { not: StatusLote.ESGOTADO }, quantidade: { gt: 0 } },
      include: { produto: true },
    });
    const mapeados = lotes.map((l: (typeof lotes)[number]) => enriquecerLote(l, limites));
    const enriquecidos = mapeados
      .filter((l: (typeof mapeados)[number]) => l.diasRestantes <= limites.diasAlerta)
      .sort((a: (typeof mapeados)[number], b: (typeof mapeados)[number]) => a.diasRestantes - b.diasRestantes)
      .slice(0, 20);
    res.json(enriquecidos);
  }),
);

// POST /lotes/cadastro-rapido - MODO 1 (lote) ou MODO 2 (individual)
const cadastroRapidoLoteSchema = z.object({
  produtoId: z.number().int(),
  quantidade: z.number().int().positive(),
  dataValidade: z.coerce.date(),
  numeroLote: z.string().optional(),
  dataEntrada: z.coerce.date().default(() => new Date()),
  localId: z.number().int().optional(),
  observacao: z.string().optional(),
});

router.post(
  '/cadastro-rapido',
  asyncHandler(async (req, res) => {
    const data = cadastroRapidoLoteSchema.parse(req.body);
    const lote = await registrarEntrada({ ...data, usuarioId: req.user?.id });
    res.status(201).json(lote);
  }),
);

const cadastroIndividualSchema = z.object({
  produtoId: z.number().int(),
  datasValidade: z.array(z.coerce.date()).min(1),
  dataEntrada: z.coerce.date().default(() => new Date()),
  localId: z.number().int().optional(),
});

router.post(
  '/cadastro-individual',
  asyncHandler(async (req, res) => {
    const data = cadastroIndividualSchema.parse(req.body);
    const lotes = await registrarEntradaIndividual(data.produtoId, data.datasValidade, {
      dataEntrada: data.dataEntrada,
      localId: data.localId,
      usuarioId: req.user?.id,
    });
    res.status(201).json(lotes);
  }),
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const schema = z.object({
      numeroLote: z.string().optional(),
      dataValidade: z.coerce.date().optional(),
      localId: z.number().int().optional(),
      observacao: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const lote = await prisma.lote.update({ where: { id }, data });
    res.json(lote);
  }),
);

router.get(
  '/util/dias-restantes',
  asyncHandler(async (req, res) => {
    const data = z.object({ data: z.coerce.date() }).parse(req.query);
    const limites = await obterLimitesValidade();
    const diasRestantes = calcularDiasRestantes(data.data);
    res.json({ diasRestantes, status: classificarStatusValidade(diasRestantes, limites) });
  }),
);

export default router;
