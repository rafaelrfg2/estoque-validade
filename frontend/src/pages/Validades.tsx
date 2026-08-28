import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownNarrowWide } from 'lucide-react';
import { api } from '../api/client';
import type { Categoria, Local, Lote, Unidade } from '../types';
import { StatusBadge } from '../components/StatusBadge';

const FILTROS = [
  { value: 'todos', label: 'Todos' },
  { value: 'vencidos', label: 'Vencidos' },
  { value: 'vence_hoje', label: 'Vence hoje' },
  { value: 'vence_7', label: 'Vence em 7 dias' },
  { value: 'vence_30', label: 'Vence em 30 dias' },
  { value: 'vence_60', label: 'Vence em 60 dias' },
  { value: 'validos', label: 'Validos' },
];

export function Validades() {
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [locais, setLocais] = useState<Local[]>([]);
  const [unidades, setUnidades] = useState<Unidade[]>([]);

  const [filtro, setFiltro] = useState('todos');
  const [categoriaId, setCategoriaId] = useState('');
  const [localId, setLocalId] = useState('');
  const [unidadeId, setUnidadeId] = useState('');
  const [loteNumero, setLoteNumero] = useState('');
  const [ordenar, setOrdenar] = useState('validade_asc');

  useEffect(() => {
    api.get('/cadastros/categorias').then((r) => setCategorias(r.data));
    api.get('/cadastros/locais').then((r) => setLocais(r.data));
    api.get('/cadastros/unidades').then((r) => setUnidades(r.data));
  }, []);

  async function carregar() {
    const params: Record<string, string> = { filtro, ordenar };
    if (categoriaId) params.categoriaId = categoriaId;
    if (localId) params.localId = localId;
    if (unidadeId) params.unidadeId = unidadeId;
    if (loteNumero) params.loteNumero = loteNumero;
    const { data } = await api.get('/lotes', { params });
    setLotes(data);
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtro, categoriaId, localId, unidadeId, loteNumero, ordenar]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-slate-800 dark:text-slate-100">Controle de Validades</h1>

      <div className="flex flex-wrap gap-2">
        {FILTROS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFiltro(f.value)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${
              filtro === f.value ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 border'
            }`}
          >
            {f.label}
          </button>
        ))}
        <button
          onClick={() => setOrdenar('dias_restantes')}
          className="ml-auto flex items-center gap-1 rounded-full border dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
        >
          <ArrowDownNarrowWide size={14} /> Mais proximos do vencimento
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <input
          placeholder="Buscar por lote"
          value={loteNumero}
          onChange={(e) => setLoteNumero(e.target.value)}
          className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100"
        />
        <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100">
          <option value="">Todas as categorias</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>{c.nome}</option>
          ))}
        </select>
        <select value={unidadeId} onChange={(e) => setUnidadeId(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100">
          <option value="">Todas as unidades</option>
          {unidades.map((u) => (
            <option key={u.id} value={u.id}>{u.nome}</option>
          ))}
        </select>
        <select value={localId} onChange={(e) => setLocalId(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100">
          <option value="">Todos os locais</option>
          {locais.map((l) => (
            <option key={l.id} value={l.id}>{l.nome}</option>
          ))}
        </select>
        <select value={ordenar} onChange={(e) => setOrdenar(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100">
          <option value="validade_asc">Validade (crescente)</option>
          <option value="validade_desc">Validade (decrescente)</option>
          <option value="produto">Produto</option>
          <option value="quantidade">Quantidade</option>
          <option value="dias_restantes">Dias restantes</option>
        </select>
      </div>

      {/* Tabela: visivel a partir de telas medias (tablets/desktop) */}
      <div className="hidden md:block overflow-x-auto rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-left text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Produto</th>
              <th className="px-4 py-3">Codigo</th>
              <th className="px-4 py-3">Lote</th>
              <th className="px-4 py-3 text-right">Quantidade</th>
              <th className="px-4 py-3">Entrada</th>
              <th className="px-4 py-3">Validade</th>
              <th className="px-4 py-3 text-right">Dias restantes</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Local</th>
            </tr>
          </thead>
          <tbody className="divide-y dark:divide-slate-700">
            {lotes.map((l) => (
              <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                <td className="px-4 py-3">
                  <Link to={`/produtos/${l.produtoId}`} className="font-medium text-brand-600 hover:underline">
                    {l.produto?.nome}
                  </Link>
                </td>
                <td className="px-4 py-3">{l.produto?.codigo}</td>
                <td className="px-4 py-3">{l.numeroLote || `#${l.id}`}</td>
                <td className="px-4 py-3 text-right">{l.quantidade}</td>
                <td className="px-4 py-3">{new Date(l.dataEntrada).toLocaleDateString('pt-BR')}</td>
                <td className="px-4 py-3">{new Date(l.dataValidade).toLocaleDateString('pt-BR')}</td>
                <td className="px-4 py-3 text-right">{l.diasRestantes}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={l.statusValidade} label={l.label} emoji={l.emoji} />
                </td>
                <td className="px-4 py-3">{l.local?.nome ?? '-'}</td>
              </tr>
            ))}
            {lotes.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-6 text-center text-slate-400 dark:text-slate-500">
                  Nenhum registro encontrado para os filtros selecionados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Cartoes: visivel apenas em telas pequenas (celular) */}
      <div className="md:hidden space-y-2">
        {lotes.map((l) => (
          <Link
            key={l.id}
            to={`/produtos/${l.produtoId}`}
            className="block rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm active:bg-slate-50 dark:active:bg-slate-700/60"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium text-slate-800 dark:text-slate-100">{l.produto?.nome}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  Lote {l.numeroLote || `#${l.id}`} · {l.quantidade} un. · {l.local?.nome ?? 'sem local'}
                </p>
              </div>
              <StatusBadge status={l.statusValidade} label={l.label} emoji={l.emoji} />
            </div>
            <div className="mt-3 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
              <span>Validade: {new Date(l.dataValidade).toLocaleDateString('pt-BR')}</span>
              <span>
                {l.diasRestantes < 0
                  ? `vencido ha ${Math.abs(l.diasRestantes)}d`
                  : l.diasRestantes === 0
                    ? 'vence hoje'
                    : `${l.diasRestantes}d restantes`}
              </span>
            </div>
          </Link>
        ))}
        {lotes.length === 0 && (
          <p className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-6 text-center text-slate-400 dark:text-slate-500">
            Nenhum registro encontrado para os filtros selecionados.
          </p>
        )}
      </div>
    </div>
  );
}
