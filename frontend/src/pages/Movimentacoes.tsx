import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Local, Movimentacao, Produto } from '../types';
import { Modal } from '../components/Modal';

const CORES_TIPO: Record<string, string> = {
  ENTRADA: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  SAIDA: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  AJUSTE: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300',
  TRANSFERENCIA: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
};

export function Movimentacoes() {
  const [movs, setMovs] = useState<Movimentacao[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [locais, setLocais] = useState<Local[]>([]);

  const [produtoId, setProdutoId] = useState('');
  const [tipo, setTipo] = useState('');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');

  const [modalAjuste, setModalAjuste] = useState(false);
  const [ajuste, setAjuste] = useState({ produtoId: '', quantidade: '', motivo: '', observacao: '' });
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  async function carregar() {
    const params: Record<string, string> = {};
    if (produtoId) params.produtoId = produtoId;
    if (tipo) params.tipo = tipo;
    if (dataInicio) params.dataInicio = dataInicio;
    if (dataFim) params.dataFim = dataFim;
    const { data } = await api.get('/movimentacoes', { params });
    setMovs(data);
  }

  useEffect(() => {
    api.get('/produtos', { params: { status: 'ativo' } }).then((r) => setProdutos(r.data));
    api.get('/cadastros/locais').then((r) => setLocais(r.data));
  }, []);

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [produtoId, tipo, dataInicio, dataFim]);

  async function salvarAjuste() {
    setErro('');
    if (!ajuste.produtoId || !ajuste.quantidade) {
      setErro('Selecione o produto e informe a quantidade (pode ser negativa).');
      return;
    }
    setSalvando(true);
    try {
      await api.post('/movimentacoes/ajuste', {
        produtoId: Number(ajuste.produtoId),
        quantidade: Number(ajuste.quantidade),
        motivo: ajuste.motivo || undefined,
        observacao: ajuste.observacao || undefined,
      });
      setModalAjuste(false);
      setAjuste({ produtoId: '', quantidade: '', motivo: '', observacao: '' });
      carregar();
    } catch (e: any) {
      setErro(e.response?.data?.message || 'Erro ao registrar ajuste.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-slate-800 dark:text-slate-100">Movimentacoes</h1>
        <button onClick={() => setModalAjuste(true)} className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900">
          Registrar ajuste manual
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <select value={produtoId} onChange={(e) => setProdutoId(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100">
          <option value="">Todos os produtos</option>
          {produtos.map((p) => (
            <option key={p.id} value={p.id}>{p.nome}</option>
          ))}
        </select>
        <select value={tipo} onChange={(e) => setTipo(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100">
          <option value="">Todos os tipos</option>
          <option value="ENTRADA">Entrada</option>
          <option value="SAIDA">Saida</option>
          <option value="AJUSTE">Ajuste</option>
          <option value="TRANSFERENCIA">Transferencia</option>
        </select>
        <input type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
        <input type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
      </div>

      {/* Tabela: visivel a partir de telas medias (tablets/desktop) */}
      <div className="hidden md:block overflow-x-auto rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-left text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Data</th>
              <th className="px-4 py-3">Produto</th>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3 text-right">Quantidade</th>
              <th className="px-4 py-3">Usuario</th>
              <th className="px-4 py-3">Motivo</th>
            </tr>
          </thead>
          <tbody className="divide-y dark:divide-slate-700">
            {movs.map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-3">{new Date(m.data).toLocaleString('pt-BR')}</td>
                <td className="px-4 py-3">{m.produto?.nome}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${CORES_TIPO[m.tipo]}`}>{m.tipo}</span>
                </td>
                <td className="px-4 py-3 text-right">{m.quantidade}</td>
                <td className="px-4 py-3">{m.usuario?.nome ?? '-'}</td>
                <td className="px-4 py-3">{m.motivo ?? '-'}</td>
              </tr>
            ))}
            {movs.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-slate-400 dark:text-slate-500">
                  Nenhuma movimentacao encontrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Cartoes: visivel apenas em telas pequenas (celular) */}
      <div className="md:hidden space-y-2">
        {movs.map((m) => (
          <div key={m.id} className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium text-slate-800 dark:text-slate-100">{m.produto?.nome}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500">{new Date(m.data).toLocaleString('pt-BR')}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${CORES_TIPO[m.tipo]}`}>{m.tipo}</span>
            </div>
            <div className="mt-3 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
              <span>{m.usuario?.nome ?? 'sem usuario'}</span>
              <span className="font-medium text-slate-800 dark:text-slate-100">{m.quantidade} un.</span>
            </div>
            {m.motivo && <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{m.motivo}</p>}
          </div>
        ))}
        {movs.length === 0 && (
          <p className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-6 text-center text-slate-400 dark:text-slate-500">
            Nenhuma movimentacao encontrada.
          </p>
        )}
      </div>

      <Modal aberto={modalAjuste} titulo="Registrar ajuste manual" onClose={() => setModalAjuste(false)}>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Produto *</label>
            <select value={ajuste.produtoId} onChange={(e) => setAjuste({ ...ajuste, produtoId: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100">
              <option value="">Selecione</option>
              {produtos.map((p) => (
                <option key={p.id} value={p.id}>{p.nome}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Quantidade (use negativo para reduzir) *</label>
            <input type="number" value={ajuste.quantidade} onChange={(e) => setAjuste({ ...ajuste, quantidade: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Motivo</label>
            <input value={ajuste.motivo} onChange={(e) => setAjuste({ ...ajuste, motivo: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Observacao</label>
            <textarea value={ajuste.observacao} onChange={(e) => setAjuste({ ...ajuste, observacao: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" rows={2} />
          </div>
          {erro && <p className="text-sm text-red-600">{erro}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setModalAjuste(false)} className="rounded-lg px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">Cancelar</button>
            <button onClick={salvarAjuste} disabled={salvando} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60">
              {salvando ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
