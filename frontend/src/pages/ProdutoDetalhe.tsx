import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, Minus } from 'lucide-react';
import { api } from '../api/client';
import type { Local, Produto, Lote } from '../types';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';

type ProdutoComLotes = Produto & { lotes: Lote[]; estoqueAtual: number };

export function ProdutoDetalhe() {
  const { id } = useParams();
  const [produto, setProduto] = useState<ProdutoComLotes | null>(null);
  const [locais, setLocais] = useState<Local[]>([]);

  const [modoEntrada, setModoEntrada] = useState<'lote' | 'individual' | null>(null);
  const [modoSaida, setModoSaida] = useState(false);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const [entradaLote, setEntradaLote] = useState({
    quantidade: '',
    dataValidade: '',
    numeroLote: '',
    dataEntrada: new Date().toISOString().slice(0, 10),
    localId: '',
    observacao: '',
  });

  const [quantidadeIndividual, setQuantidadeIndividual] = useState('1');
  const [datasIndividuais, setDatasIndividuais] = useState<string[]>(['']);

  const [saida, setSaida] = useState({ quantidade: '', motivo: '', observacao: '' });

  async function carregar() {
    const { data } = await api.get(`/produtos/${id}`);
    setProduto(data);
  }

  useEffect(() => {
    carregar();
    api.get('/cadastros/locais').then((r) => setLocais(r.data));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function ajustarQuantidadeIndividual(qtd: string) {
    setQuantidadeIndividual(qtd);
    const n = Math.max(1, Number(qtd) || 1);
    setDatasIndividuais((atual) => {
      const novo = [...atual];
      while (novo.length < n) novo.push('');
      return novo.slice(0, n);
    });
  }

  async function salvarEntradaLote() {
    setErro('');
    if (!entradaLote.quantidade || !entradaLote.dataValidade) {
      setErro('Informe quantidade e data de validade.');
      return;
    }
    setSalvando(true);
    try {
      await api.post('/lotes/cadastro-rapido', {
        produtoId: Number(id),
        quantidade: Number(entradaLote.quantidade),
        dataValidade: entradaLote.dataValidade,
        numeroLote: entradaLote.numeroLote || undefined,
        dataEntrada: entradaLote.dataEntrada,
        localId: entradaLote.localId ? Number(entradaLote.localId) : undefined,
        observacao: entradaLote.observacao || undefined,
      });
      setModoEntrada(null);
      setEntradaLote({ quantidade: '', dataValidade: '', numeroLote: '', dataEntrada: new Date().toISOString().slice(0, 10), localId: '', observacao: '' });
      carregar();
    } catch (e: any) {
      setErro(e.response?.data?.message || 'Erro ao registrar entrada.');
    } finally {
      setSalvando(false);
    }
  }

  async function salvarEntradaIndividual() {
    setErro('');
    const datasValidas = datasIndividuais.filter(Boolean);
    if (datasValidas.length !== datasIndividuais.length || datasValidas.length === 0) {
      setErro('Preencha a data de validade de todas as unidades.');
      return;
    }
    setSalvando(true);
    try {
      await api.post('/lotes/cadastro-individual', {
        produtoId: Number(id),
        datasValidade: datasValidas,
        dataEntrada: new Date().toISOString().slice(0, 10),
      });
      setModoEntrada(null);
      setDatasIndividuais(['']);
      setQuantidadeIndividual('1');
      carregar();
    } catch (e: any) {
      setErro(e.response?.data?.message || 'Erro ao registrar entrada individual.');
    } finally {
      setSalvando(false);
    }
  }

  async function salvarSaida() {
    setErro('');
    if (!saida.quantidade) {
      setErro('Informe a quantidade a retirar.');
      return;
    }
    setSalvando(true);
    try {
      await api.post('/movimentacoes/saida', {
        produtoId: Number(id),
        quantidade: Number(saida.quantidade),
        motivo: saida.motivo || undefined,
        observacao: saida.observacao || undefined,
      });
      setModoSaida(false);
      setSaida({ quantidade: '', motivo: '', observacao: '' });
      carregar();
    } catch (e: any) {
      setErro(e.response?.data?.message || 'Erro ao registrar saida.');
    } finally {
      setSalvando(false);
    }
  }

  if (!produto) return <p className="text-slate-500 dark:text-slate-400">Carregando...</p>;

  return (
    <div className="space-y-5">
      <div className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">{produto.nome}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Codigo: {produto.codigo}</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button onClick={() => setModoEntrada('lote')} className="flex items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700">
              <Plus size={16} /> Adicionar estoque
            </button>
            <button onClick={() => setModoSaida(true)} className="flex items-center justify-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700">
              <Minus size={16} /> Registrar saida
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-slate-500 dark:text-slate-400">Categoria</p>
            <p className="font-medium text-slate-800 dark:text-slate-100">{produto.categoria.nome}</p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Unidade</p>
            <p className="font-medium text-slate-800 dark:text-slate-100">{produto.unidade.nome}</p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Estoque atual</p>
            <p className={`font-semibold ${produto.estoqueAtual < produto.estoqueMinimo ? 'text-red-600 dark:text-red-400' : 'text-slate-800 dark:text-slate-100'}`}>
              {produto.estoqueAtual}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Estoque minimo</p>
            <p className="font-medium text-slate-800 dark:text-slate-100">{produto.estoqueMinimo}</p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Lotes e Validades</h2>

        {/* Tabela: visivel a partir de telas medias */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-left text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2">Lote</th>
                <th className="px-3 py-2 text-right">Quantidade</th>
                <th className="px-3 py-2">Entrada</th>
                <th className="px-3 py-2">Validade</th>
                <th className="px-3 py-2 text-right">Dias restantes</th>
                <th className="px-3 py-2">Situacao</th>
                <th className="px-3 py-2">Local</th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-slate-700">
              {produto.lotes.map((l) => (
                <tr key={l.id}>
                  <td className="px-3 py-2">{l.numeroLote || `#${l.id}`}</td>
                  <td className="px-3 py-2 text-right">{l.quantidade}</td>
                  <td className="px-3 py-2">{new Date(l.dataEntrada).toLocaleDateString('pt-BR')}</td>
                  <td className="px-3 py-2">{new Date(l.dataValidade).toLocaleDateString('pt-BR')}</td>
                  <td className="px-3 py-2 text-right">{l.diasRestantes}</td>
                  <td className="px-3 py-2">
                    <StatusBadge status={l.statusValidade} label={l.label} emoji={l.emoji} />
                  </td>
                  <td className="px-3 py-2">{l.local?.nome ?? '-'}</td>
                </tr>
              ))}
              {produto.lotes.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-slate-400 dark:text-slate-500">
                    Nenhum lote cadastrado ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Cartoes: visivel apenas em telas pequenas (celular) */}
        <div className="md:hidden space-y-2">
          {produto.lotes.map((l) => (
            <div key={l.id} className="rounded-lg border dark:border-slate-700 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-slate-800 dark:text-slate-100">Lote {l.numeroLote || `#${l.id}`}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">{l.local?.nome ?? 'sem local'}</p>
                </div>
                <StatusBadge status={l.statusValidade} label={l.label} emoji={l.emoji} />
              </div>
              <div className="mt-2 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
                <span>Validade: {new Date(l.dataValidade).toLocaleDateString('pt-BR')}</span>
                <span className="font-medium text-slate-800 dark:text-slate-100">{l.quantidade} un.</span>
              </div>
            </div>
          ))}
          {produto.lotes.length === 0 && (
            <p className="py-6 text-center text-slate-400 dark:text-slate-500">Nenhum lote cadastrado ainda.</p>
          )}
        </div>
      </div>

      {/* Modal: adicionar estoque */}
      <Modal aberto={modoEntrada !== null} titulo="Adicionar estoque" onClose={() => setModoEntrada(null)}>
        <div className="mb-4 flex gap-2 text-sm">
          <button
            onClick={() => setModoEntrada('lote')}
            className={`rounded-lg px-3 py-1.5 ${modoEntrada === 'lote' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}
          >
            Por lote (mesma validade)
          </button>
          <button
            onClick={() => setModoEntrada('individual')}
            className={`rounded-lg px-3 py-1.5 ${modoEntrada === 'individual' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}
          >
            Cadastrar individualmente
          </button>
        </div>

        {modoEntrada === 'lote' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Quantidade *</label>
                <input type="number" min={1} value={entradaLote.quantidade} onChange={(e) => setEntradaLote({ ...entradaLote, quantidade: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Data de validade *</label>
                <input type="date" value={entradaLote.dataValidade} onChange={(e) => setEntradaLote({ ...entradaLote, dataValidade: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Numero do lote</label>
                <input value={entradaLote.numeroLote} onChange={(e) => setEntradaLote({ ...entradaLote, numeroLote: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Data de entrada</label>
                <input type="date" value={entradaLote.dataEntrada} onChange={(e) => setEntradaLote({ ...entradaLote, dataEntrada: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Local</label>
              <select value={entradaLote.localId} onChange={(e) => setEntradaLote({ ...entradaLote, localId: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100">
                <option value="">Nao informado</option>
                {locais.map((l) => (
                  <option key={l.id} value={l.id}>{l.nome}</option>
                ))}
              </select>
            </div>
            {erro && <p className="text-sm text-red-600">{erro}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setModoEntrada(null)} className="rounded-lg px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">Cancelar</button>
              <button onClick={salvarEntradaLote} disabled={salvando} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60">
                {salvando ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        )}

        {modoEntrada === 'individual' && (
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Quantidade de unidades</label>
              <input type="number" min={1} value={quantidadeIndividual} onChange={(e) => ajustarQuantidadeIndividual(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
            </div>
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {datasIndividuais.map((data, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-20 text-xs text-slate-500 dark:text-slate-400">Unidade {idx + 1}</span>
                  <input
                    type="date"
                    value={data}
                    onChange={(e) => {
                      const novo = [...datasIndividuais];
                      novo[idx] = e.target.value;
                      setDatasIndividuais(novo);
                    }}
                    className="flex-1 rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              ))}
            </div>
            {erro && <p className="text-sm text-red-600">{erro}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setModoEntrada(null)} className="rounded-lg px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">Cancelar</button>
              <button onClick={salvarEntradaIndividual} disabled={salvando} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60">
                {salvando ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal: registrar saida */}
      <Modal aberto={modoSaida} titulo="Registrar saida (FEFO)" onClose={() => setModoSaida(false)}>
        <div className="space-y-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            O sistema retira automaticamente das unidades com validade mais proxima (First Expire, First Out).
          </p>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Quantidade *</label>
            <input type="number" min={1} value={saida.quantidade} onChange={(e) => setSaida({ ...saida, quantidade: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Motivo</label>
            <input value={saida.motivo} onChange={(e) => setSaida({ ...saida, motivo: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" placeholder="Ex: uso interno, descarte, etc." />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Observacao</label>
            <textarea value={saida.observacao} onChange={(e) => setSaida({ ...saida, observacao: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" rows={2} />
          </div>
          {erro && <p className="text-sm text-red-600">{erro}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setModoSaida(false)} className="rounded-lg px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">Cancelar</button>
            <button onClick={salvarSaida} disabled={salvando} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60">
              {salvando ? 'Salvando...' : 'Confirmar saida'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
