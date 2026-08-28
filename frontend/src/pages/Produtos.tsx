import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { api } from '../api/client';
import type { Categoria, Produto, Unidade } from '../types';
import { Modal } from '../components/Modal';
import { useAuth } from '../context/AuthContext';

export function Produtos() {
  const { isAdmin } = useAuth();
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [unidades, setUnidades] = useState<Unidade[]>([]);

  const [busca, setBusca] = useState('');
  const [codigo, setCodigo] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [unidadeId, setUnidadeId] = useState('');
  const [status, setStatus] = useState('ativo');
  const [ordenar, setOrdenar] = useState('nome');

  const [modalAberto, setModalAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [ultimoCodigoGerado, setUltimoCodigoGerado] = useState<string | null>(null);
  const [novo, setNovo] = useState({
    nome: '',
    descricao: '',
    categoriaId: '',
    unidadeId: '',
    estoqueMinimo: '0',
    estoqueMaximo: '',
  });

  useEffect(() => {
    api.get('/cadastros/categorias').then((r) => setCategorias(r.data));
    api.get('/cadastros/unidades').then((r) => setUnidades(r.data));
  }, []);

  async function carregar() {
    const params: Record<string, string> = { ordenar };
    if (busca) params.busca = busca;
    if (codigo) params.codigo = codigo;
    if (categoriaId) params.categoriaId = categoriaId;
    if (unidadeId) params.unidadeId = unidadeId;
    if (status) params.status = status;
    const { data } = await api.get('/produtos', { params });
    setProdutos(data);
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca, codigo, categoriaId, unidadeId, status, ordenar]);

  const categoriaOptions = useMemo(() => categorias.filter((c) => c.ativo), [categorias]);
  const unidadeOptions = useMemo(() => unidades.filter((u) => u.ativo), [unidades]);

  async function salvarProduto() {
    setErro('');
    if (!novo.nome || !novo.categoriaId || !novo.unidadeId) {
      setErro('Preencha nome, categoria e unidade.');
      return;
    }
    setSalvando(true);
    try {
      const { data } = await api.post('/produtos', {
        nome: novo.nome,
        descricao: novo.descricao || undefined,
        categoriaId: Number(novo.categoriaId),
        unidadeId: Number(novo.unidadeId),
        estoqueMinimo: Number(novo.estoqueMinimo || 0),
        estoqueMaximo: novo.estoqueMaximo ? Number(novo.estoqueMaximo) : undefined,
      });
      setModalAberto(false);
      setUltimoCodigoGerado(data.codigo);
      setNovo({ nome: '', descricao: '', categoriaId: '', unidadeId: '', estoqueMinimo: '0', estoqueMaximo: '' });
      carregar();
    } catch (e: any) {
      setErro(e.response?.data?.message || 'Erro ao salvar produto.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-slate-800 dark:text-slate-100">Produtos</h1>
        {isAdmin && (
          <button
            onClick={() => setModalAberto(true)}
            className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            <Plus size={16} /> Novo produto
          </button>
        )}
      </div>

      {ultimoCodigoGerado && (
        <div className="flex items-center justify-between rounded-lg bg-emerald-50 dark:bg-emerald-900/30 px-4 py-2 text-sm text-emerald-700 dark:text-emerald-300">
          <span>Produto cadastrado com sucesso! Codigo gerado: <strong>{ultimoCodigoGerado}</strong></span>
          <button onClick={() => setUltimoCodigoGerado(null)} className="text-emerald-600 dark:text-emerald-400 hover:underline">
            fechar
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-2.5 text-slate-400 dark:text-slate-500" size={16} />
          <input
            placeholder="Buscar por nome"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 py-2 pl-9 pr-3 text-sm bg-white dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <input
          placeholder="Buscar por codigo"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100"
        />
        <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100">
          <option value="">Todas as categorias</option>
          {categoriaOptions.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
        <select value={unidadeId} onChange={(e) => setUnidadeId(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100">
          <option value="">Todas as unidades</option>
          {unidadeOptions.map((u) => (
            <option key={u.id} value={u.id}>
              {u.nome} ({u.sigla})
            </option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100">
          <option value="ativo">Ativos</option>
          <option value="inativo">Inativos</option>
          <option value="">Todos</option>
        </select>
        <select value={ordenar} onChange={(e) => setOrdenar(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm lg:col-span-1 bg-white dark:bg-slate-900 dark:text-slate-100">
          <option value="nome">Ordenar: Nome (A-Z)</option>
          <option value="codigo">Ordenar: Codigo</option>
          <option value="estoque">Ordenar: Estoque (maior)</option>
          <option value="estoque_asc">Ordenar: Estoque (menor)</option>
          <option value="data_cadastro">Ordenar: Data de cadastro</option>
        </select>
      </div>

      {/* Tabela: visivel a partir de telas medias (tablets/desktop) */}
      <div className="hidden md:block overflow-x-auto rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-left text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Codigo</th>
              <th className="px-4 py-3">Produto</th>
              <th className="px-4 py-3">Categoria</th>
              <th className="px-4 py-3">Unidade</th>
              <th className="px-4 py-3 text-right">Estoque atual</th>
              <th className="px-4 py-3 text-right">Minimo</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y dark:divide-slate-700">
            {produtos.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                <td className="px-4 py-3">
                  <Link to={`/produtos/${p.id}`} className="font-medium text-brand-600 hover:underline">
                    {p.codigo}
                  </Link>
                </td>
                <td className="px-4 py-3">{p.nome}</td>
                <td className="px-4 py-3">{p.categoria?.nome}</td>
                <td className="px-4 py-3">{p.unidade?.sigla}</td>
                <td className={`px-4 py-3 text-right font-medium ${((p.estoqueAtual ?? 0) < p.estoqueMinimo) ? 'text-red-600 dark:text-red-400' : 'text-slate-800 dark:text-slate-100'}`}>
                  {p.estoqueAtual ?? 0}
                </td>
                <td className="px-4 py-3 text-right text-slate-500 dark:text-slate-400">{p.estoqueMinimo}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${p.ativo ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                    {p.ativo ? 'Ativo' : 'Inativo'}
                  </span>
                </td>
              </tr>
            ))}
            {produtos.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-slate-400 dark:text-slate-500">
                  Nenhum produto encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Cartoes: visivel apenas em telas pequenas (celular) - mais facil de ler que rolar uma tabela */}
      <div className="md:hidden space-y-2">
        {produtos.map((p) => (
          <Link
            key={p.id}
            to={`/produtos/${p.id}`}
            className="block rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm active:bg-slate-50 dark:active:bg-slate-700/60"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium text-slate-800 dark:text-slate-100">{p.nome}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500">Codigo {p.codigo} · {p.categoria?.nome}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${p.ativo ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                {p.ativo ? 'Ativo' : 'Inativo'}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="text-slate-500 dark:text-slate-400">{p.unidade?.sigla}</span>
              <span className={`font-medium ${((p.estoqueAtual ?? 0) < p.estoqueMinimo) ? 'text-red-600 dark:text-red-400' : 'text-slate-800 dark:text-slate-100'}`}>
                {p.estoqueAtual ?? 0} em estoque {((p.estoqueAtual ?? 0) < p.estoqueMinimo) && '(abaixo do minimo)'}
              </span>
            </div>
          </Link>
        ))}
        {produtos.length === 0 && (
          <p className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-6 text-center text-slate-400 dark:text-slate-500">
            Nenhum produto encontrado.
          </p>
        )}
      </div>

      <Modal aberto={modalAberto} titulo="Novo produto" onClose={() => setModalAberto(false)}>
        <div className="space-y-3">
          <p className="rounded-lg bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
            O codigo interno e' gerado automaticamente pelo sistema (numerico e sequencial) assim que voce salvar.
          </p>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Nome *</label>
            <input value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Descricao</label>
            <textarea value={novo.descricao} onChange={(e) => setNovo({ ...novo, descricao: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Categoria *</label>
              <select value={novo.categoriaId} onChange={(e) => setNovo({ ...novo, categoriaId: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100">
                <option value="">Selecione</option>
                {categoriaOptions.map((c) => (
                  <option key={c.id} value={c.id}>{c.nome}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Unidade de medida *</label>
              <select value={novo.unidadeId} onChange={(e) => setNovo({ ...novo, unidadeId: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100">
                <option value="">Selecione</option>
                {unidadeOptions.map((u) => (
                  <option key={u.id} value={u.id}>{u.nome} ({u.sigla})</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Estoque minimo</label>
              <input type="number" value={novo.estoqueMinimo} onChange={(e) => setNovo({ ...novo, estoqueMinimo: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Estoque maximo</label>
              <input type="number" value={novo.estoqueMaximo} onChange={(e) => setNovo({ ...novo, estoqueMaximo: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
            </div>
          </div>

          {erro && <p className="text-sm text-red-600">{erro}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setModalAberto(false)} className="rounded-lg px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">
              Cancelar
            </button>
            <button onClick={salvarProduto} disabled={salvando} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60">
              {salvando ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
