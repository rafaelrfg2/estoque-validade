import { prisma } from '../config/prisma';

const CHAVE_CONTADOR = 'proximo_codigo_produto';

/**
 * Gera o proximo codigo interno numerico e incremental para um produto (comecando em 1).
 * Usa uma transacao com bloqueio de linha (FOR UPDATE) para evitar que dois cadastros
 * simultaneos recebam o mesmo numero.
 */
export async function gerarProximoCodigoProduto(): Promise<string> {
  return prisma.$transaction(async (tx: any) => {
    const linhas = await tx.$queryRaw<{ valor: string }[]>`
      SELECT valor FROM configuracoes WHERE chave = ${CHAVE_CONTADOR} FOR UPDATE
    `;

    const atual = linhas[0] ? Number(linhas[0].valor) : 1;
    const codigo = String(atual);
    const proximo = String(atual + 1);

    if (linhas[0]) {
      await tx.configuracao.update({ where: { chave: CHAVE_CONTADOR }, data: { valor: proximo } });
    } else {
      await tx.configuracao.create({ data: { chave: CHAVE_CONTADOR, valor: proximo } });
    }

    return codigo;
  });
}
