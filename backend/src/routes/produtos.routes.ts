import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { authMiddleware, somenteAdministrador } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { calcularEstoqueAtual } from '../services/estoqueService';
import { enriquecerLote, obterLimitesValidade } from '../services/validadeService';
import { gerarProximoCodigoProduto } from '../services/codigoProdutoService';

const router = Router();
router.use(authMiddleware);

const ORDENACOES: Record<string, any> = {
  nome: { nome: 'asc' },
  nome_desc: { nome: 'desc' },
  codigo: { codigo: 'asc' },
  data_cadastro: { createdAt: 'desc' },
};

// GET /produtos - listagem com filtros e ordenacao
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { busca, codigo, categoriaId, unidadeId, status, ordenar } = req.query as Record<string, string>;

    const where: any = {};
    if (busca) where.nome = { contains: busca, mode: 'insensitive' };
    if (codigo) where.codigo = { contains: codigo, mode: 'insensitive' };
    if (categoriaId) where.categoriaId = Number(categoriaId);
    if (unidadeId) where.unidadeId = Number(unidadeId);
    if (status === 'ativo') where.ativo = true;
    if (status === 'inativo') where.ativo = false;

    const orderBy = ORDENACOES[ordenar] ?? ORDENACOES.nome;

    const produtos = await prisma.produto.findMany({
      where,
      orderBy,
      include: { categoria: true, unidade: true },
    });

    // Estoque calculado por produto (para exibir na listagem e permitir ordenar por quantidade)
    const comEstoque = await Promise.all(
      produtos.map(async (p: { id: number }) => ({ ...p, estoqueAtual: await calcularEstoqueAtual(p.id) })),
    );

    if (ordenar === 'estoque') comEstoque.sort((a, b) => b.estoqueAtual - a.estoqueAtual);
    if (ordenar === 'estoque_asc') comEstoque.sort((a, b) => a.estoqueAtual - b.estoqueAtual);

    res.json(comEstoque);
  }),
);

// GET /produtos/:id - detalhe do produto com seus lotes/validades
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const produto = await prisma.produto.findUnique({
      where: { id },
      include: { categoria: true, unidade: true },
    });
    if (!produto) throw new AppError('Produto nao encontrado.', 404);

    const lotes = await prisma.lote.findMany({
      where: { produtoId: id },
      include: { local: true },
      orderBy: { dataValidade: 'asc' },
    });

    const limites = await obterLimitesValidade();
    const lotesEnriquecidos = lotes.map((l: (typeof lotes)[number]) => enriquecerLote(l, limites));
    const estoqueAtual = await calcularEstoqueAtual(id);

    res.json({ ...produto, estoqueAtual, lotes: lotesEnriquecidos });
  }),
);

// O codigo interno e' sempre gerado pelo backend (numerico, incremental, comecando em 1).
// O campo nunca e' aceito vindo do cliente na criacao, e nunca pode ser alterado depois.
const produtoSchema = z.object({
  nome: z.string().min(1),
  descricao: z.string().optional(),
  categoriaId: z.number().int(),
  unidadeId: z.number().int(),
  estoqueMinimo: z.number().int().min(0).default(0),
  estoqueMaximo: z.number().int().min(0).optional(),
});

router.post(
  '/',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    const data = produtoSchema.parse(req.body);
    const codigo = await gerarProximoCodigoProduto();

    const produto = await prisma.produto.create({
      data: { ...data, codigo },
      include: { categoria: true, unidade: true },
    });
    res.status(201).json(produto);
  }),
);

router.put(
  '/:id',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = produtoSchema.partial().parse(req.body);
    const produto = await prisma.produto.update({
      where: { id },
      data,
      include: { categoria: true, unidade: true },
    });
    res.json(produto);
  }),
);

// Exclusao = desativacao (regra de negocio: nunca apagar historico)
router.delete(
  '/:id',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    await prisma.produto.update({ where: { id }, data: { ativo: false } });
    res.status(204).send();
  }),
);

router.patch(
  '/:id/reativar',
  somenteAdministrador,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const produto = await prisma.produto.update({ where: { id }, data: { ativo: true } });
    res.json(produto);
  }),
);

export default router;
