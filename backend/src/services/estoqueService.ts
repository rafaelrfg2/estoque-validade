import { StatusLote, TipoMovimentacao, type Lote } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import { calcularDiasRestantes } from './validadeService';

// Tipo simplificado do "tx" recebido dentro de prisma.$transaction(async (tx) => { ... }).
// Usamos `any` aqui de proposito: o tipo preciso (Prisma.TransactionClient) so fica
// disponivel apos `npx prisma generate` rodar com acesso total a internet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TransactionClient = any;

/**
 * Regra de negocio: lotes vencidos nao contam como estoque disponivel para uso normal,
 * mas continuam registrados no sistema (nunca sao apagados).
 */
export async function calcularEstoqueAtual(produtoId: number): Promise<number> {
  const lotes = await prisma.lote.findMany({
    where: { produtoId, status: { not: StatusLote.ESGOTADO } },
  });
  const hoje = new Date();
  return lotes.reduce((total: number, lote: Lote) => {
    const vencido = calcularDiasRestantes(lote.dataValidade, hoje) < 0;
    if (vencido) return total; // vencido nao conta como disponivel
    return total + lote.quantidade;
  }, 0);
}

export async function atualizarStatusLotesVencidos(produtoId?: number) {
  const hoje = new Date();
  await prisma.lote.updateMany({
    where: {
      dataValidade: { lt: hoje },
      status: { in: [StatusLote.DISPONIVEL] },
      ...(produtoId ? { produtoId } : {}),
    },
    data: { status: StatusLote.VENCIDO },
  });
}

interface EntradaInput {
  produtoId: number;
  quantidade: number;
  numeroLote?: string | null;
  dataEntrada: Date;
  dataValidade: Date;
  localId?: number | null;
  observacao?: string | null;
  usuarioId?: number;
}

export async function registrarEntrada(input: EntradaInput) {
  return prisma.$transaction(async (tx: TransactionClient) => {
    const produto = await tx.produto.findUnique({ where: { id: input.produtoId } });
    if (!produto) throw new AppError('Produto nao encontrado.', 404);

    const lote = await tx.lote.create({
      data: {
        produtoId: input.produtoId,
        numeroLote: input.numeroLote ?? null,
        quantidade: input.quantidade,
        dataEntrada: input.dataEntrada,
        dataValidade: input.dataValidade,
        localId: input.localId ?? null,
        observacao: input.observacao ?? null,
        status: StatusLote.DISPONIVEL,
      },
    });

    await tx.movimentacao.create({
      data: {
        produtoId: input.produtoId,
        loteId: lote.id,
        tipo: TipoMovimentacao.ENTRADA,
        quantidade: input.quantidade,
        usuarioId: input.usuarioId,
        motivo: 'Entrada de estoque',
        observacao: input.observacao ?? null,
      },
    });

    return lote;
  });
}

/**
 * Cadastro rapido "por lote": N unidades com a MESMA validade -> um unico registro de Lote.
 * Cadastro "individual": para cada data informada, cria-se um Lote com quantidade 1.
 */
export async function registrarEntradaIndividual(
  produtoId: number,
  datas: Date[],
  opts: { dataEntrada: Date; localId?: number | null; usuarioId?: number },
) {
  return prisma.$transaction(async (tx: TransactionClient) => {
    const produto = await tx.produto.findUnique({ where: { id: produtoId } });
    if (!produto) throw new AppError('Produto nao encontrado.', 404);

    const lotesCriados = [];
    for (const dataValidade of datas) {
      const lote = await tx.lote.create({
        data: {
          produtoId,
          quantidade: 1,
          dataEntrada: opts.dataEntrada,
          dataValidade,
          localId: opts.localId ?? null,
          status: StatusLote.DISPONIVEL,
        },
      });
      await tx.movimentacao.create({
        data: {
          produtoId,
          loteId: lote.id,
          tipo: TipoMovimentacao.ENTRADA,
          quantidade: 1,
          usuarioId: opts.usuarioId,
          motivo: 'Entrada individual de estoque',
        },
      });
      lotesCriados.push(lote);
    }
    return lotesCriados;
  });
}

interface SaidaInput {
  produtoId: number;
  quantidade: number;
  motivo?: string | null;
  observacao?: string | null;
  usuarioId?: number;
  permitirEstoqueNegativo?: boolean;
}

/**
 * FEFO - First Expire, First Out.
 * Retira a quantidade solicitada priorizando sempre os lotes com validade mais proxima,
 * dentre os lotes ainda dentro da validade e com quantidade disponivel.
 */
export async function registrarSaidaFEFO(input: SaidaInput) {
  return prisma.$transaction(async (tx: TransactionClient) => {
    const produto = await tx.produto.findUnique({ where: { id: input.produtoId } });
    if (!produto) throw new AppError('Produto nao encontrado.', 404);

    const hoje = new Date();
    const lotesDisponiveis = await tx.lote.findMany({
      where: {
        produtoId: input.produtoId,
        status: StatusLote.DISPONIVEL,
        quantidade: { gt: 0 },
        dataValidade: { gte: hoje }, // vencidos nao sao usados na saida normal (FEFO)
      },
      orderBy: { dataValidade: 'asc' }, // vence primeiro, sai primeiro
    });

    const totalDisponivel = lotesDisponiveis.reduce((acc: number, l: Lote) => acc + l.quantidade, 0);

    if (totalDisponivel < input.quantidade && !input.permitirEstoqueNegativo) {
      throw new AppError(
        `Estoque insuficiente. Disponivel: ${totalDisponivel}, solicitado: ${input.quantidade}.`,
        400,
      );
    }

    let restante = input.quantidade;
    const consumo: { loteId: number; quantidade: number }[] = [];

    for (const lote of lotesDisponiveis) {
      if (restante <= 0) break;
      const retirar = Math.min(lote.quantidade, restante);
      if (retirar <= 0) continue;

      const novaQuantidade = lote.quantidade - retirar;
      await tx.lote.update({
        where: { id: lote.id },
        data: {
          quantidade: novaQuantidade,
          status: novaQuantidade === 0 ? StatusLote.ESGOTADO : StatusLote.DISPONIVEL,
        },
      });

      await tx.movimentacao.create({
        data: {
          produtoId: input.produtoId,
          loteId: lote.id,
          tipo: TipoMovimentacao.SAIDA,
          quantidade: retirar,
          usuarioId: input.usuarioId,
          motivo: input.motivo ?? 'Saida de estoque (FEFO)',
          observacao: input.observacao ?? null,
        },
      });

      consumo.push({ loteId: lote.id, quantidade: retirar });
      restante -= retirar;
    }

    // Se ainda restar quantidade e estoque negativo estiver habilitado,
    // registra a saida "excedente" sem vincular a um lote especifico.
    if (restante > 0 && input.permitirEstoqueNegativo) {
      await tx.movimentacao.create({
        data: {
          produtoId: input.produtoId,
          tipo: TipoMovimentacao.SAIDA,
          quantidade: restante,
          usuarioId: input.usuarioId,
          motivo: input.motivo ?? 'Saida de estoque (estoque negativo autorizado)',
          observacao: input.observacao ?? null,
        },
      });
    }

    return { consumo, quantidadeSolicitada: input.quantidade };
  });
}

export async function registrarAjuste(params: {
  produtoId: number;
  loteId?: number;
  quantidade: number; // pode ser positivo ou negativo
  motivo?: string;
  observacao?: string;
  usuarioId?: number;
}) {
  return prisma.$transaction(async (tx: TransactionClient) => {
    if (params.loteId) {
      const lote = await tx.lote.findUnique({ where: { id: params.loteId } });
      if (!lote) throw new AppError('Lote nao encontrado.', 404);
      const novaQuantidade = lote.quantidade + params.quantidade;
      if (novaQuantidade < 0) throw new AppError('Ajuste resultaria em quantidade negativa no lote.', 400);
      await tx.lote.update({
        where: { id: params.loteId },
        data: {
          quantidade: novaQuantidade,
          status: novaQuantidade === 0 ? StatusLote.ESGOTADO : StatusLote.DISPONIVEL,
        },
      });
    }

    return tx.movimentacao.create({
      data: {
        produtoId: params.produtoId,
        loteId: params.loteId,
        tipo: TipoMovimentacao.AJUSTE,
        quantidade: params.quantidade,
        usuarioId: params.usuarioId,
        motivo: params.motivo ?? 'Ajuste manual de estoque',
        observacao: params.observacao,
      },
    });
  });
}

export async function registrarTransferencia(params: {
  produtoId: number;
  loteId: number;
  novoLocalId: number;
  usuarioId?: number;
  observacao?: string;
}) {
  return prisma.$transaction(async (tx: TransactionClient) => {
    const lote = await tx.lote.findUnique({ where: { id: params.loteId } });
    if (!lote) throw new AppError('Lote nao encontrado.', 404);

    await tx.lote.update({ where: { id: params.loteId }, data: { localId: params.novoLocalId } });

    return tx.movimentacao.create({
      data: {
        produtoId: params.produtoId,
        loteId: params.loteId,
        tipo: TipoMovimentacao.TRANSFERENCIA,
        quantidade: lote.quantidade,
        usuarioId: params.usuarioId,
        motivo: 'Transferencia de local',
        observacao: params.observacao,
      },
    });
  });
}

