import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, RotateCcw } from 'lucide-react';
import { api } from '../api/client';
import type { Categoria, Local, Unidade, Usuario } from '../types';
import { useAuth } from '../context/AuthContext';

type Aba = 'categorias' | 'unidades' | 'locais' | 'usuarios';

// Ativos sempre aparecem primeiro na lista; entre itens do mesmo status, mantem ordem alfabetica
function ordenarPorStatus<T extends { nome: string; ativo?: boolean }>(itens: T[]): T[] {
  return [...itens].sort((a, b) => {
    const ativoA = a.ativo !== false;
    const ativoB = b.ativo !== false;
    if (ativoA !== ativoB) return ativoA ? -1 : 1;
    return a.nome.localeCompare(b.nome);
  });
}

function ListaGenerica<T extends { id: number; nome: string; ativo?: boolean }>({
  titulo,
  itens,
  onCriar,
  onDesativar,
  onReativar,
  camposExtra,
}: {
  titulo: string;
  itens: T[];
  onCriar: (nome: string, extra: string) => void;
  onDesativar: (id: number) => void;
  onReativar: (id: number) => void;
  camposExtra?: { label: string; placeholder: string };
}) {
  const [nome, setNome] = useState('');
  const [extra, setExtra] = useState('');

  const itensOrdenados = useMemo(() => ordenarPorStatus(itens), [itens]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    onCriar(nome.trim(), extra.trim());
    setNome('');
    setExtra('');
  }

  return (
    <div className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm">
      <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">{titulo}</h2>
      <form onSubmit={handleSubmit} className="mb-4 flex flex-wrap gap-2">
        <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome" className="flex-1 min-w-[160px] rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
        {camposExtra && (
          <input value={extra} onChange={(e) => setExtra(e.target.value)} placeholder={camposExtra.placeholder} className="w-32 rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
        )}
        <button type="submit" className="flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700">
          <Plus size={16} /> Adicionar
        </button>
      </form>
      <ul className="divide-y dark:divide-slate-700">
        {itensOrdenados.map((item) => {
          const ativo = item.ativo !== false;
          return (
            <li key={item.id} className="flex items-center justify-between py-2 text-sm">
              <span className={ativo ? 'text-slate-800 dark:text-slate-100' : 'text-slate-400 dark:text-slate-500 line-through'}>
                {item.nome}
              </span>
              {ativo ? (
                <button onClick={() => onDesativar(item.id)} title="Desativar" className="text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400">
                  <Trash2 size={16} />
                </button>
              ) : (
                <button
                  onClick={() => onReativar(item.id)}
                  title="Reativar"
                  className="flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 px-2 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                >
                  <RotateCcw size={14} /> Reativar
                </button>
              )}
            </li>
          );
        })}
        {itensOrdenados.length === 0 && <li className="py-3 text-center text-slate-400 dark:text-slate-500">Nenhum registro.</li>}
      </ul>
    </div>
  );
}

export function Cadastros() {
  const { isAdmin, usuario: usuarioLogado } = useAuth();
  const [aba, setAba] = useState<Aba>('categorias');
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [unidades, setUnidades] = useState<Unidade[]>([]);
  const [locais, setLocais] = useState<Local[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [novoUsuario, setNovoUsuario] = useState({ nome: '', email: '', senha: '', perfil: 'USUARIO' as 'USUARIO' | 'ADMINISTRADOR' });
  const [erroUsuario, setErroUsuario] = useState('');
  const [salvandoUsuarioId, setSalvandoUsuarioId] = useState<number | null>(null);

  async function carregarTudo() {
    const [c, u, l] = await Promise.all([
      api.get('/cadastros/categorias'),
      api.get('/cadastros/unidades'),
      api.get('/cadastros/locais'),
    ]);
    setCategorias(c.data);
    setUnidades(u.data);
    setLocais(l.data);
    if (isAdmin) {
      const us = await api.get('/auth/usuarios');
      setUsuarios(us.data);
    }
  }

  useEffect(() => {
    carregarTudo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function criarUsuario(e: FormEvent) {
    e.preventDefault();
    setErroUsuario('');
    try {
      await api.post('/auth/usuarios', novoUsuario);
      setNovoUsuario({ nome: '', email: '', senha: '', perfil: 'USUARIO' });
      carregarTudo();
    } catch (err: any) {
      setErroUsuario(err.response?.data?.message || 'Erro ao criar usuario.');
    }
  }

  async function alterarPerfilUsuario(id: number, perfil: 'USUARIO' | 'ADMINISTRADOR') {
    setSalvandoUsuarioId(id);
    setErroUsuario('');
    try {
      await api.patch(`/auth/usuarios/${id}`, { perfil });
      carregarTudo();
    } catch (err: any) {
      setErroUsuario(err.response?.data?.message || 'Erro ao alterar permissao.');
    } finally {
      setSalvandoUsuarioId(null);
    }
  }

  async function alternarStatusUsuario(id: number, ativo: boolean) {
    setSalvandoUsuarioId(id);
    setErroUsuario('');
    try {
      await api.patch(`/auth/usuarios/${id}`, { ativo });
      carregarTudo();
    } catch (err: any) {
      setErroUsuario(err.response?.data?.message || 'Erro ao alterar status do usuario.');
    } finally {
      setSalvandoUsuarioId(null);
    }
  }

  const usuariosOrdenados = useMemo(() => ordenarPorStatus(usuarios), [usuarios]);

  const ABAS: { id: Aba; label: string }[] = [
    { id: 'categorias', label: 'Categorias' },
    { id: 'unidades', label: 'Unidades' },
    { id: 'locais', label: 'Locais' },
    { id: 'usuarios', label: 'Usuarios' },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-slate-800 dark:text-slate-100">Cadastros</h1>

      <div className="flex flex-wrap gap-2">
        {ABAS.map((a) => (
          <button
            key={a.id}
            onClick={() => setAba(a.id)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${aba === a.id ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 border dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'}`}
          >
            {a.label}
          </button>
        ))}
      </div>

      {aba === 'categorias' && (
        <ListaGenerica
          titulo="Categorias de produtos"
          itens={categorias}
          onCriar={async (nome) => {
            await api.post('/cadastros/categorias', { nome });
            carregarTudo();
          }}
          onDesativar={async (id) => {
            await api.delete(`/cadastros/categorias/${id}`);
            carregarTudo();
          }}
          onReativar={async (id) => {
            await api.patch(`/cadastros/categorias/${id}/reativar`);
            carregarTudo();
          }}
        />
      )}

      {aba === 'unidades' && (
        <ListaGenerica
          titulo="Unidades de medida"
          itens={unidades}
          camposExtra={{ label: 'Sigla', placeholder: 'Sigla (ex: UN)' }}
          onCriar={async (nome, sigla) => {
            await api.post('/cadastros/unidades', { nome, sigla: sigla || nome.slice(0, 3).toUpperCase() });
            carregarTudo();
          }}
          onDesativar={async (id) => {
            await api.delete(`/cadastros/unidades/${id}`);
            carregarTudo();
          }}
          onReativar={async (id) => {
            await api.patch(`/cadastros/unidades/${id}/reativar`);
            carregarTudo();
          }}
        />
      )}

      {aba === 'locais' && (
        <ListaGenerica
          titulo="Locais de armazenamento"
          itens={locais}
          onCriar={async (nome) => {
            await api.post('/cadastros/locais', { nome });
            carregarTudo();
          }}
          onDesativar={async (id) => {
            await api.delete(`/cadastros/locais/${id}`);
            carregarTudo();
          }}
          onReativar={async (id) => {
            await api.patch(`/cadastros/locais/${id}/reativar`);
            carregarTudo();
          }}
        />
      )}

      {aba === 'usuarios' && (
        <div className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Usuarios do sistema</h2>
          {isAdmin && (
            <form onSubmit={criarUsuario} className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-5">
              <input placeholder="Nome" value={novoUsuario.nome} onChange={(e) => setNovoUsuario({ ...novoUsuario, nome: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm sm:col-span-1 bg-white dark:bg-slate-900 dark:text-slate-100" />
              <input placeholder="E-mail" type="email" value={novoUsuario.email} onChange={(e) => setNovoUsuario({ ...novoUsuario, email: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm sm:col-span-1 bg-white dark:bg-slate-900 dark:text-slate-100" />
              <input placeholder="Senha" type="password" value={novoUsuario.senha} onChange={(e) => setNovoUsuario({ ...novoUsuario, senha: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm sm:col-span-1 bg-white dark:bg-slate-900 dark:text-slate-100" />
              <select value={novoUsuario.perfil} onChange={(e) => setNovoUsuario({ ...novoUsuario, perfil: e.target.value as any })} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm sm:col-span-1 bg-white dark:bg-slate-900 dark:text-slate-100">
                <option value="USUARIO">Usuario</option>
                <option value="ADMINISTRADOR">Administrador</option>
              </select>
              <button type="submit" className="flex items-center justify-center gap-1 rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700">
                <Plus size={16} /> Criar
              </button>
            </form>
          )}
          {erroUsuario && <p className="mb-2 text-sm text-red-600 dark:text-red-400">{erroUsuario}</p>}
          <ul className="divide-y dark:divide-slate-700 text-sm">
            {usuariosOrdenados.map((u) => {
              const ativo = u.ativo !== false;
              const ehVoceMesmo = u.id === usuarioLogado?.id;
              return (
                <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className={ativo ? '' : 'opacity-50'}>
                    <span className="font-medium text-slate-800 dark:text-slate-100">{u.nome}</span>{' '}
                    <span className="text-slate-400 dark:text-slate-500">({u.email})</span>
                    {!ativo && <span className="ml-2 text-xs text-red-500 dark:text-red-400">inativo</span>}
                  </span>

                  {isAdmin ? (
                    <div className="flex items-center gap-2">
                      <select
                        value={u.perfil}
                        disabled={salvandoUsuarioId === u.id || ehVoceMesmo}
                        onChange={(e) => alterarPerfilUsuario(u.id, e.target.value as 'USUARIO' | 'ADMINISTRADOR')}
                        title={ehVoceMesmo ? 'Voce nao pode alterar sua propria permissao' : 'Alterar permissao'}
                        className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-slate-100 px-2 py-1 text-xs disabled:opacity-50"
                      >
                        <option value="USUARIO">Usuario</option>
                        <option value="ADMINISTRADOR">Administrador</option>
                      </select>

                      {ativo ? (
                        <button
                          onClick={() => alternarStatusUsuario(u.id, false)}
                          disabled={salvandoUsuarioId === u.id || ehVoceMesmo}
                          title={ehVoceMesmo ? 'Voce nao pode desativar a si mesmo' : 'Desativar usuario'}
                          className="text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-30"
                        >
                          <Trash2 size={16} />
                        </button>
                      ) : (
                        <button
                          onClick={() => alternarStatusUsuario(u.id, true)}
                          disabled={salvandoUsuarioId === u.id}
                          className="flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 px-2 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                        >
                          <RotateCcw size={14} /> Reativar
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className="rounded-full bg-slate-100 dark:bg-slate-700 px-2 py-0.5 text-xs text-slate-600 dark:text-slate-300">{u.perfil}</span>
                  )}
                </li>
              );
            })}
            {usuariosOrdenados.length === 0 && <li className="py-3 text-center text-slate-400 dark:text-slate-500">Nenhum usuario cadastrado.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
