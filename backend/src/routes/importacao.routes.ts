import { Router } from 'express';
import multer from 'multer';
import Papa from 'papaparse';
import ExcelJS from 'exceljs';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { authMiddleware, somenteAdministrador } from '../middleware/auth';
import { registrarEntrada } from '../services/estoqueService';

const router = Router();
router.use(authMiddleware, somenteAdministrador);

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

interface LinhaImportacao {
  codigo: string;
  nome: string;
  categoria: string;
  unidade: string;
  quantidade: number;
  lote?: string;
  dataValidade?: string;
  local?: string;
}

async function lerArquivo(file: Express.Multer.File): Promise<Record<string, string>[]> {
  if (file.mimetype.includes('csv') || file.originalname.endsWith('.csv')) {
    const texto = file.buffer.toString('utf-8');
    const parsed = Papa.parse<Record<string, string>>(texto, { header: true, skipEmptyLines: true });
    return parsed.data;
  }

  // Excel
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(file.buffer as any);
  const sheet = workbook.worksheets[0];
  const [headerRow, ...rows] = sheet.getRows(1, sheet.rowCount) ?? [];
  if (!headerRow) return [];
  const headers = (headerRow.values as any[]).slice(1).map((h) => String(h ?? '').trim());
  return rows
    .filter((r) => r)
    .map((row) => {
      const values = (row!.values as any[]).slice(1);
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = values[i] !== undefined && values[i] !== null ? String(values[i]) : '';
      });
      return obj;
    });
}

function normalizarLinha(raw: Record<string, string>): { linha: LinhaImportacao | null; erros: string[] } {
  const erros: string[] = [];
  const codigo = raw['Codigo'] || raw['codigo'] || raw['código'] || '';
  const nome = raw['Nome'] || raw['nome'] || '';
  const categoria = raw['Categoria'] || raw['categoria'] || '';
  const unidade = raw['Unidade'] || raw['unidade'] || '';
  const quantidadeStr = raw['Quantidade'] || raw['quantidade'] || '0';
  const lote = raw['Lote'] || raw['lote'] || undefined;
  const dataValidade = raw['Data de validade'] || raw['dataValidade'] || raw['validade'] || undefined;
  const local = raw['Local'] || raw['local'] || undefined;

  if (!codigo) erros.push('Codigo ausente.');
  if (!nome) erros.push('Nome ausente.');
  if (!categoria) erros.push('Categoria ausente.');
  if (!unidade) erros.push('Unidade ausente.');
  const quantidade = Number(quantidadeStr);
  if (Number.isNaN(quantidade) || quantidade < 0) erros.push('Quantidade invalida.');

  if (erros.length > 0) return { linha: null, erros };

  return {
    linha: { codigo, nome, categoria, unidade, quantidade, lote, dataValidade, local },
    erros: [],
  };
}

// POST /importacao/preview - le o arquivo e retorna previa com possiveis erros, sem gravar nada
router.post(
  '/preview',
  upload.single('arquivo'),
  asyncHandler(async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'Nenhum arquivo enviado.' });

    const linhasBrutas = await lerArquivo(req.file);
    const resultado = linhasBrutas.map((raw, index) => {
      const { linha, erros } = normalizarLinha(raw);
      return { indice: index + 1, linha: linha ?? raw, erros, valido: erros.length === 0 };
    });

    res.json({
      totalLinhas: resultado.length,
      validas: resultado.filter((r) => r.valido).length,
      invalidas: resultado.filter((r) => !r.valido).length,
      linhas: resultado,
    });
  }),
);

// POST /importacao/confirmar - recebe as linhas ja validadas pelo frontend e grava no banco
const confirmarSchema = z.object({
  linhas: z.array(
    z.object({
      codigo: z.string(),
      nome: z.string(),
      categoria: z.string(),
      unidade: z.string(),
      quantidade: z.number(),
      lote: z.string().optional(),
      dataValidade: z.string().optional(),
      local: z.string().optional(),
    }),
  ),
});

router.post(
  '/confirmar',
  asyncHandler(async (req, res) => {
    const { linhas } = confirmarSchema.parse(req.body);
    const criados: string[] = [];
    const falhas: { codigo: string; erro: string }[] = [];

    for (const linha of linhas) {
      try {
        const categoria = await prisma.categoria.upsert({
          where: { nome: linha.categoria },
          update: {},
          create: { nome: linha.categoria },
        });
        const unidadeExistente = await prisma.unidade.findFirst({
          where: { OR: [{ nome: linha.unidade }, { sigla: linha.unidade }] },
        });
        const unidade =
          unidadeExistente ??
          (await prisma.unidade.create({ data: { nome: linha.unidade, sigla: linha.unidade.slice(0, 5).toUpperCase() } }));

        const produto = await prisma.produto.upsert({
          where: { codigo: linha.codigo },
          update: { nome: linha.nome, categoriaId: categoria.id, unidadeId: unidade.id },
          create: {
            codigo: linha.codigo,
            nome: linha.nome,
            categoriaId: categoria.id,
            unidadeId: unidade.id,
            estoqueMinimo: 0,
          },
        });

        if (linha.quantidade > 0 && linha.dataValidade) {
          let local = null;
          if (linha.local) {
            local = await prisma.local.upsert({
              where: { nome: linha.local },
              update: {},
              create: { nome: linha.local },
            });
          }
          await registrarEntrada({
            produtoId: produto.id,
            quantidade: linha.quantidade,
            numeroLote: linha.lote,
            dataEntrada: new Date(),
            dataValidade: new Date(linha.dataValidade),
            localId: local?.id,
            usuarioId: req.user?.id,
          });
        }

        criados.push(linha.codigo);
      } catch (e: any) {
        falhas.push({ codigo: linha.codigo, erro: e.message ?? 'Erro desconhecido' });
      }
    }

    res.json({ importados: criados.length, falhas });
  }),
);

export default router;
