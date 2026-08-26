import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Boxes, Package, PackageX, TrendingDown } from 'lucide-react';
import { api } from '../api/client';
import type { DashboardData, Lote } from '../types';

const CORES_SITUACAO: Record<string, string> = {
  Vencidos: '#dc2626',
  'Ate 7 dias': '#ea580c',
  'Ate 30 dias': '#ca8a04',
  'Ate 60 dias': '#65a30d',
  'Acima de 60 dias': '#16a34a',
};

function Card({
  titulo,
  valor,
  icone: Icone,
  cor,
}: {
  titulo: string;
  valor: number;
  icone: any;
  cor: string;
}) {
  return (
    <div className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{titulo}</p>
        <div className={`rounded-lg p-2 ${cor}`}>
          <Icone size={18} className="text-white" />
        </div>
      </div>
      <p className="mt-2 text-2xl font-semibold text-slate-800 dark:text-slate-100">{valor}</p>
    </div>
  );
}

export function Dashboard() {
  const [dados, setDados] = useState<DashboardData | null>(null);
  const [alertas, setAlertas] = useState<Lote[]>([]);

  useEffect(() => {
    api.get<DashboardData>('/dashboard').then((r) => setDados(r.data));
    api.get<Lote[]>('/lotes/alertas').then((r) => setAlertas(r.data));
  }, []);

  if (!dados) return <p className="text-slate-500 dark:text-slate-400">Carregando...</p>;

  const { cards, graficos } = dados;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-800 dark:text-slate-100">Dashboard</h1>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        <Card titulo="Total de produtos" valor={cards.totalProdutos} icone={Package} cor="bg-brand-600" />
        <Card titulo="Estoque total" valor={cards.estoqueTotal} icone={Boxes} cor="bg-emerald-600" />
        <Card titulo="Vencidos" valor={cards.vencidos} icone={PackageX} cor="bg-red-600" />
        <Card titulo="Vencendo hoje" valor={cards.vencendoHoje} icone={AlertTriangle} cor="bg-red-500" />
        <Card titulo="Vencendo em 7 dias" valor={cards.vencendo7} icone={AlertTriangle} cor="bg-orange-500" />
        <Card titulo="Vencendo em 30 dias" valor={cards.vencendo30} icone={AlertTriangle} cor="bg-yellow-500" />
        <Card titulo="Estoque abaixo do minimo" valor={cards.estoqueAbaixoMinimo} icone={TrendingDown} cor="bg-slate-600" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Produtos por categoria</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={graficos.produtosPorCategoria}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="categoria" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="quantidade" fill="#2563eb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Situacao das validades</h2>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={graficos.situacaoValidades} dataKey="quantidade" nameKey="situacao" outerRadius={90} label>
                {graficos.situacaoValidades.map((entry) => (
                  <Cell key={entry.situacao} fill={CORES_SITUACAO[entry.situacao] || '#94a3b8'} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Produtos com maior quantidade em estoque</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={graficos.topEstoque} layout="vertical" margin={{ left: 40 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" allowDecimals={false} />
              <YAxis type="category" dataKey="produto" width={140} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="quantidade" fill="#16a34a" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Atencao: produtos proximos do vencimento</h2>
        {alertas.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Nenhum produto proximo do vencimento no momento.</p>
        ) : (
          <ul className="divide-y dark:divide-slate-700">
            {alertas.map((lote) => (
              <li key={lote.id}>
                <Link
                  to={`/produtos/${lote.produtoId}`}
                  className="flex items-center justify-between gap-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <span className="flex items-center gap-2">
                    <span>{lote.emoji}</span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">{lote.produto?.nome}</span>
                    <span className="text-slate-400 dark:text-slate-500">
                      ({lote.quantidade} un. - lote {lote.numeroLote || 's/n'})
                    </span>
                  </span>
                  <span className="text-slate-600 dark:text-slate-300">
                    {lote.diasRestantes < 0
                      ? `vencido ha ${Math.abs(lote.diasRestantes)} dia(s)`
                      : lote.diasRestantes === 0
                        ? 'vence hoje'
                        : `vence em ${lote.diasRestantes} dia(s)`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
