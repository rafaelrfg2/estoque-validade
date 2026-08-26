export type Perfil = 'ADMINISTRADOR' | 'USUARIO';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
  ativo?: boolean;
}

export interface Categoria {
  id: number;
  nome: string;
  ativo: boolean;
}

export interface Unidade {
  id: number;
  nome: string;
  sigla: string;
  ativo: boolean;
}

export interface Local {
  id: number;
  nome: string;
  descricao?: string | null;
  ativo: boolean;
}

export interface Produto {
  id: number;
  codigo: string;
  nome: string;
  descricao?: string | null;
  categoriaId: number;
  categoria: Categoria;
  unidadeId: number;
  unidade: Unidade;
  estoqueMinimo: number;
  estoqueMaximo?: number | null;
  ativo: boolean;
  createdAt: string;
  updatedAt: string;
  estoqueAtual?: number;
}

export type StatusValidade = 'VENCIDO' | 'VENCE_HOJE' | 'CRITICO' | 'ALERTA' | 'ATENCAO' | 'VALIDO';

export interface Lote {
  id: number;
  produtoId: number;
  produto?: Produto;
  numeroLote?: string | null;
  quantidade: number;
  dataEntrada: string;
  dataValidade: string;
  localId?: number | null;
  local?: Local | null;
  observacao?: string | null;
  status: 'DISPONIVEL' | 'VENCIDO' | 'ESGOTADO' | 'BLOQUEADO';
  diasRestantes: number;
  statusValidade: StatusValidade;
  cor: string;
  emoji: string;
  label: string;
}

export type TipoMovimentacao = 'ENTRADA' | 'SAIDA' | 'AJUSTE' | 'TRANSFERENCIA';

export interface Movimentacao {
  id: number;
  produtoId: number;
  produto: Produto;
  loteId?: number | null;
  lote?: Lote | null;
  tipo: TipoMovimentacao;
  quantidade: number;
  data: string;
  usuario?: { id: number; nome: string } | null;
  motivo?: string | null;
  observacao?: string | null;
}

export interface DashboardData {
  cards: {
    totalProdutos: number;
    estoqueTotal: number;
    vencidos: number;
    vencendoHoje: number;
    vencendo7: number;
    vencendo30: number;
    estoqueAbaixoMinimo: number;
  };
  graficos: {
    produtosPorCategoria: { categoria: string; quantidade: number }[];
    situacaoValidades: { situacao: string; quantidade: number }[];
    topEstoque: { produto: string; quantidade: number }[];
  };
}
