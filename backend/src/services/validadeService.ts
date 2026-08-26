import { prisma } from '../config/prisma';

export type StatusValidade =
  | 'VENCIDO'
  | 'VENCE_HOJE'
  | 'CRITICO' // ate X dias (padrao 7)
  | 'ALERTA' // ate Y dias (padrao 30)
  | 'ATENCAO' // ate Z dias (padrao 60)
  | 'VALIDO';

export interface LimitesValidade {
  diasAlertaCritico: number;
  diasAlerta: number;
  diasAtencao: number;
}

const CHAVES = {
  critico: 'dias_alerta_critico',
  alerta: 'dias_alerta',
  atencao: 'dias_atencao',
};

export async function obterLimitesValidade(): Promise<LimitesValidade> {
  const configs = await prisma.configuracao.findMany({
    where: { chave: { in: Object.values(CHAVES) } },
  });
  const mapa = new Map<string, number>(
    configs.map((c: { chave: string; valor: string }) => [c.chave, Number(c.valor)]),
  );
  return {
    diasAlertaCritico: mapa.get(CHAVES.critico) ?? 7,
    diasAlerta: mapa.get(CHAVES.alerta) ?? 30,
    diasAtencao: mapa.get(CHAVES.atencao) ?? 60,
  };
}

export function calcularDiasRestantes(dataValidade: Date, referencia: Date = new Date()): number {
  const umDiaMs = 1000 * 60 * 60 * 24;
  const validade = new Date(dataValidade);
  validade.setHours(0, 0, 0, 0);
  const hoje = new Date(referencia);
  hoje.setHours(0, 0, 0, 0);
  return Math.round((validade.getTime() - hoje.getTime()) / umDiaMs);
}

export function classificarStatusValidade(
  diasRestantes: number,
  limites: LimitesValidade,
): StatusValidade {
  if (diasRestantes < 0) return 'VENCIDO';
  if (diasRestantes === 0) return 'VENCE_HOJE';
  if (diasRestantes <= limites.diasAlertaCritico) return 'CRITICO';
  if (diasRestantes <= limites.diasAlerta) return 'ALERTA';
  if (diasRestantes <= limites.diasAtencao) return 'ATENCAO';
  return 'VALIDO';
}

// Cor/emoji de apoio para o frontend (o frontend tambem pode calcular sozinho a partir do status)
export const CORES_STATUS: Record<StatusValidade, { cor: string; emoji: string; label: string }> = {
  VENCIDO: { cor: 'red', emoji: '🔴', label: 'Vencido' },
  VENCE_HOJE: { cor: 'red', emoji: '🔴', label: 'Vence hoje' },
  CRITICO: { cor: 'orange', emoji: '🟠', label: 'Vence em breve' },
  ALERTA: { cor: 'yellow', emoji: '🟡', label: 'Atencao' },
  ATENCAO: { cor: 'yellow', emoji: '🟡', label: 'Atencao' },
  VALIDO: { cor: 'green', emoji: '🟢', label: 'Valido' },
};

export function enriquecerLote<T extends { dataValidade: Date }>(
  lote: T,
  limites: LimitesValidade,
) {
  const diasRestantes = calcularDiasRestantes(lote.dataValidade);
  const statusValidade = classificarStatusValidade(diasRestantes, limites);
  return {
    ...lote,
    diasRestantes,
    statusValidade,
    ...CORES_STATUS[statusValidade],
  };
}
