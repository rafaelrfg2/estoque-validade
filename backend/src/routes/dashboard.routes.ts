import { Router } from 'express';
import { StatusLote } from '@prisma/client';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { authMiddleware } from '../middleware/auth';
import { calcularEstoqueAtual } from '../services/estoqueService';
import { enriquecerLote, obterLimitesValidade } from '../services/validadeService';

const router = Router();
router.use(authMiddleware);

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const [produtos, lotesRaw] = await Promise.all([
      prisma.produto.findMany({ where: { ativo: true }, include: { categoria: true } }),
      prisma.lote.findMany({ where: { status: { not: StatusLote.ESGOTADO } } }),
    ]);

    const limites = await obterLimitesValidade();
    const lotes = lotesRaw.map((l: (typeof lotesRaw)[number]) => enriquecerLote(l, limites));

    const totalProdutos = produtos.length;
    const estoqueTotal = lotes
      .filter((l: (typeof lotes)[number]) => l.statusValidade !== 'VENCIDO')
      .reduce((acc: number, l: (typeof lotes)[number]) => acc + l.quantidade, 0);

    const vencidos = lotes.filter((l: (typeof lotes)[number]) => l.statusValidade === 'VENCIDO').reduce((a: number, l: (typeof lotes)[number]) => a + l.quantidade, 0);
    const vencendoHoje = lotes.filter((l: (typeof lotes)[number]) => l.statusValidade === 'VENCE_HOJE').reduce((a: number, l: (typeof lotes)[number]) => a + l.quantidade, 0);
    const vencendo7 = lotes.filter((l: (typeof lotes)[number]) => l.diasRestantes >= 0 && l.diasRestantes <= 7).reduce((a: number, l: (typeof lotes)[number]) => a + l.quantidade, 0);
    const vencendo30 = lotes.filter((l: (typeof lotes)[number]) => l.diasRestantes >= 0 && l.diasRestantes <= 30).reduce((a: number, l: (typeof lotes)[number]) => a + l.quantidade, 0);

    // Estoque abaixo do minimo
    let estoqueAbaixoMinimo = 0;
    const estoquePorProduto: { produto: string; quantidade: number }[] = [];
    for (const produto of produtos) {
      const atual = await calcularEstoqueAtual(produto.id);
      if (atual < produto.estoqueMinimo) estoqueAbaixoMinimo += 1;
      estoquePorProduto.push({ produto: produto.nome, quantidade: atual });
    }

    // Produtos por categoria
    const porCategoriaMap = new Map<string, number>();
    for (const p of produtos) {
      porCategoriaMap.set(p.categoria.nome, (porCategoriaMap.get(p.categoria.nome) ?? 0) + 1);
    }
    const produtosPorCategoria = Array.from(porCategoriaMap.entries()).map(([categoria, quantidade]) => ({
      categoria,
      quantidade,
    }));

    // Situacao das validades (para grafico de pizza/barras)
    const situacaoValidades = [
      { situacao: 'Vencidos', quantidade: lotes.filter((l: (typeof lotes)[number]) => l.statusValidade === 'VENCIDO').length },
      {
        situacao: 'Ate 7 dias',
        quantidade: lotes.filter((l: (typeof lotes)[number]) => l.diasRestantes >= 0 && l.diasRestantes <= 7).length,
      },
      {
        situacao: 'Ate 30 dias',
        quantidade: lotes.filter((l: (typeof lotes)[number]) => l.diasRestantes > 7 && l.diasRestantes <= 30).length,
      },
      {
        situacao: 'Ate 60 dias',
        quantidade: lotes.filter((l: (typeof lotes)[number]) => l.diasRestantes > 30 && l.diasRestantes <= 60).length,
      },
      { situacao: 'Acima de 60 dias', quantidade: lotes.filter((l: (typeof lotes)[number]) => l.diasRestantes > 60).length },
    ];

    // Top 10 produtos com maior estoque
    const topEstoque = estoquePorProduto.sort((a, b) => b.quantidade - a.quantidade).slice(0, 10);

    res.json({
      cards: {
        totalProdutos,
        estoqueTotal,
        vencidos,
        vencendoHoje,
        vencendo7,
        vencendo30,
        estoqueAbaixoMinimo,
      },
      graficos: {
        produtosPorCategoria,
        situacaoValidades,
        topEstoque,
      },
    });
  }),
);

export default router;
