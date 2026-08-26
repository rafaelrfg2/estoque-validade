import { Router } from 'express';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import Papa from 'papaparse';
import { StatusLote } from '@prisma/client';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { authMiddleware } from '../middleware/auth';
import { calcularEstoqueAtual } from '../services/estoqueService';
import { enriquecerLote, obterLimitesValidade } from '../services/validadeService';

const router = Router();
router.use(authMiddleware);

type Formato = 'json' | 'csv' | 'excel' | 'pdf';

async function relatorioEstoque() {
  const produtos = await prisma.produto.findMany({ include: { categoria: true, unidade: true } });
  const linhas = [];
  for (const p of produtos) {
    linhas.push({
      Produto: p.nome,
      Codigo: p.codigo,
      Categoria: p.categoria.nome,
      Quantidade: await calcularEstoqueAtual(p.id),
      Unidade: p.unidade.sigla,
      'Estoque minimo': p.estoqueMinimo,
      'Estoque maximo': p.estoqueMaximo ?? '-',
    });
  }
  return linhas;
}

async function relatorioVencidos() {
  const limites = await obterLimitesValidade();
  const lotes = await prisma.lote.findMany({
    where: { status: { not: StatusLote.ESGOTADO } },
    include: { produto: true, local: true },
  });
  const mapeados = lotes.map((l: (typeof lotes)[number]) => enriquecerLote(l, limites));
  return mapeados
    .filter((l: (typeof mapeados)[number]) => l.statusValidade === 'VENCIDO')
    .map((l: (typeof mapeados)[number]) => ({
      Produto: l.produto.nome,
      Lote: l.numeroLote ?? '-',
      Quantidade: l.quantidade,
      'Data de validade': l.dataValidade.toLocaleDateString('pt-BR'),
      'Dias vencido': Math.abs(l.diasRestantes),
      Local: l.local?.nome ?? '-',
    }));
}

async function relatorioProximosVencimento(dias: number) {
  const limites = await obterLimitesValidade();
  const lotes = await prisma.lote.findMany({
    where: { status: { not: StatusLote.ESGOTADO } },
    include: { produto: true, local: true },
  });
  const mapeados2 = lotes.map((l: (typeof lotes)[number]) => enriquecerLote(l, limites));
  return mapeados2
    .filter((l: (typeof mapeados2)[number]) => l.diasRestantes >= 0 && l.diasRestantes <= dias)
    .sort((a: (typeof mapeados2)[number], b: (typeof mapeados2)[number]) => a.diasRestantes - b.diasRestantes)
    .map((l: (typeof mapeados2)[number]) => ({
      Produto: l.produto.nome,
      Lote: l.numeroLote ?? '-',
      Quantidade: l.quantidade,
      'Data de validade': l.dataValidade.toLocaleDateString('pt-BR'),
      'Dias restantes': l.diasRestantes,
      Situacao: l.label,
      Local: l.local?.nome ?? '-',
    }));
}

async function relatorioMovimentacoes(filtros: {
  produtoId?: string;
  tipo?: string;
  usuarioId?: string;
  dataInicio?: string;
  dataFim?: string;
}) {
  const where: any = {};
  if (filtros.produtoId) where.produtoId = Number(filtros.produtoId);
  if (filtros.tipo) where.tipo = filtros.tipo;
  if (filtros.usuarioId) where.usuarioId = Number(filtros.usuarioId);
  if (filtros.dataInicio || filtros.dataFim) {
    where.data = {};
    if (filtros.dataInicio) where.data.gte = new Date(filtros.dataInicio);
    if (filtros.dataFim) where.data.lte = new Date(filtros.dataFim);
  }
  const movs = await prisma.movimentacao.findMany({
    where,
    include: { produto: true, usuario: true },
    orderBy: { data: 'desc' },
  });
  return movs.map((m: (typeof movs)[number]) => ({
    Data: m.data.toLocaleString('pt-BR'),
    Produto: m.produto.nome,
    Tipo: m.tipo,
    Quantidade: m.quantidade,
    Usuario: m.usuario?.nome ?? '-',
    Motivo: m.motivo ?? '-',
  }));
}

async function responderRelatorio(res: any, nome: string, linhas: Record<string, unknown>[], formato: Formato) {
  if (formato === 'json' || !formato) {
    return res.json(linhas);
  }

  if (formato === 'csv') {
    const csv = Papa.unparse(linhas);
    res.header('Content-Type', 'text/csv; charset=utf-8');
    res.attachment(`${nome}.csv`);
    return res.send('\uFEFF' + csv); // BOM para acentuacao correta no Excel
  }

  if (formato === 'excel') {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(nome);
    if (linhas.length > 0) {
      sheet.columns = Object.keys(linhas[0]).map((key) => ({ header: key, key, width: 22 }));
      sheet.addRows(linhas);
      sheet.getRow(1).font = { bold: true };
    }
    res.header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.attachment(`${nome}.xlsx`);
    await workbook.xlsx.write(res);
    return res.end();
  }

  if (formato === 'pdf') {
    res.header('Content-Type', 'application/pdf');
    res.attachment(`${nome}.pdf`);
    const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
    doc.pipe(res);
    doc.fontSize(14).text(nome, { align: 'center' });
    doc.moveDown();
    doc.fontSize(8);
    if (linhas.length > 0) {
      const colunas = Object.keys(linhas[0]);
      doc.text(colunas.join('   |   '));
      doc.moveDown(0.5);
      linhas.forEach((linha) => {
        doc.text(colunas.map((c) => String(linha[c] ?? '-')).join('   |   '));
      });
    } else {
      doc.text('Nenhum registro encontrado.');
    }
    doc.end();
    return;
  }

  return res.status(400).json({ message: 'Formato invalido.' });
}

router.get(
  '/estoque',
  asyncHandler(async (req, res) => {
    const linhas = await relatorioEstoque();
    await responderRelatorio(res, 'relatorio-estoque', linhas, (req.query.formato as Formato) || 'json');
  }),
);

router.get(
  '/vencidos',
  asyncHandler(async (req, res) => {
    const linhas = await relatorioVencidos();
    await responderRelatorio(res, 'relatorio-vencidos', linhas, (req.query.formato as Formato) || 'json');
  }),
);

router.get(
  '/proximos-vencimento',
  asyncHandler(async (req, res) => {
    const dias = Number(req.query.dias || 30);
    const linhas = await relatorioProximosVencimento(dias);
    await responderRelatorio(res, `relatorio-proximos-${dias}-dias`, linhas, (req.query.formato as Formato) || 'json');
  }),
);

router.get(
  '/movimentacoes',
  asyncHandler(async (req, res) => {
    const { produtoId, tipo, usuarioId, dataInicio, dataFim, formato } = req.query as Record<string, string>;
    const linhas = await relatorioMovimentacoes({ produtoId, tipo, usuarioId, dataInicio, dataFim });
    await responderRelatorio(res, 'relatorio-movimentacoes', linhas, (formato as Formato) || 'json');
  }),
);

export default router;
