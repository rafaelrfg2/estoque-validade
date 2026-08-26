import { useEffect, useState } from 'react';
import { Download, RefreshCw, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface Backup {
  nome: string;
  tamanhoBytes: number;
  criadoEm: string;
}

function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function Configuracoes() {
  const { isAdmin } = useAuth();
  const [config, setConfig] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState('');
  const [salvando, setSalvando] = useState(false);

  const [backups, setBackups] = useState<Backup[]>([]);
  const [gerandoBackup, setGerandoBackup] = useState(false);
  const [erroBackup, setErroBackup] = useState('');

  useEffect(() => {
    api.get('/configuracoes').then((r) => setConfig(r.data));
    if (isAdmin) carregarBackups();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function carregarBackups() {
    try {
      const { data } = await api.get('/backup');
      setBackups(data);
    } catch {
      // silencioso: se a rota falhar, apenas mantem a lista vazia
    }
  }

  function set(campo: string, valor: string) {
    setConfig((atual) => ({ ...atual, [campo]: valor }));
  }

  async function salvar() {
    setSalvando(true);
    setMensagem('');
    try {
      await api.put('/configuracoes', config);
      setMensagem('Configuracoes salvas com sucesso.');
    } finally {
      setSalvando(false);
    }
  }

  async function gerarBackup() {
    setGerandoBackup(true);
    setErroBackup('');
    try {
      await api.post('/backup');
      await carregarBackups();
    } catch (e: any) {
      setErroBackup(e.response?.data?.message || 'Erro ao gerar backup.');
    } finally {
      setGerandoBackup(false);
    }
  }

  async function baixarBackup(nome: string) {
    const response = await api.get(`/backup/${nome}/download`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.download = nome;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function apagarBackup(nome: string) {
    await api.delete(`/backup/${nome}`);
    carregarBackups();
  }

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-semibold text-slate-800 dark:text-slate-100">Configuracoes</h1>

      <div className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Alertas de vencimento</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Alerta critico (dias)</label>
            <input
              type="number"
              disabled={!isAdmin}
              value={config.dias_alerta_critico ?? ''}
              onChange={(e) => set('dias_alerta_critico', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm disabled:bg-slate-100 dark:disabled:bg-slate-800 bg-white dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Alerta (dias)</label>
            <input
              type="number"
              disabled={!isAdmin}
              value={config.dias_alerta ?? ''}
              onChange={(e) => set('dias_alerta', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm disabled:bg-slate-100 dark:disabled:bg-slate-800 bg-white dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Atencao (dias)</label>
            <input
              type="number"
              disabled={!isAdmin}
              value={config.dias_atencao ?? ''}
              onChange={(e) => set('dias_atencao', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm disabled:bg-slate-100 dark:disabled:bg-slate-800 bg-white dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
      </div>

      <div className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Estoque</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Estoque minimo padrao</label>
            <input
              type="number"
              disabled={!isAdmin}
              value={config.estoque_minimo_padrao ?? ''}
              onChange={(e) => set('estoque_minimo_padrao', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm disabled:bg-slate-100 dark:disabled:bg-slate-800 bg-white dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Estoque maximo padrao</label>
            <input
              type="number"
              disabled={!isAdmin}
              value={config.estoque_maximo_padrao ?? ''}
              onChange={(e) => set('estoque_maximo_padrao', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm disabled:bg-slate-100 dark:disabled:bg-slate-800 bg-white dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex items-center gap-2 pt-5">
            <input
              type="checkbox"
              disabled={!isAdmin}
              checked={config.permitir_estoque_negativo === 'true'}
              onChange={(e) => set('permitir_estoque_negativo', String(e.target.checked))}
            />
            <label className="text-sm text-slate-700 dark:text-slate-200">Permitir estoque negativo</label>
          </div>
        </div>
      </div>

      {isAdmin && (
        <div>
          {mensagem && <p className="mb-2 text-sm text-emerald-600 dark:text-emerald-400">{mensagem}</p>}
          <button onClick={salvar} disabled={salvando} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60">
            {salvando ? 'Salvando...' : 'Salvar configuracoes'}
          </button>
        </div>
      )}

      {isAdmin ? (
        <div className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Backup do banco de dados</h2>
            <button
              onClick={gerarBackup}
              disabled={gerandoBackup}
              className="flex items-center gap-2 rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
            >
              <RefreshCw size={14} className={gerandoBackup ? 'animate-spin' : ''} />
              {gerandoBackup ? 'Gerando...' : 'Gerar backup agora'}
            </button>
          </div>

          {erroBackup && <p className="mb-2 text-sm text-red-600 dark:text-red-400">{erroBackup}</p>}

          <ul className="divide-y dark:divide-slate-700 text-sm">
            {backups.map((b) => (
              <li key={b.nome} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <p className="font-medium text-slate-800 dark:text-slate-100">{b.nome}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    {new Date(b.criadoEm).toLocaleString('pt-BR')} · {formatarTamanho(b.tamanhoBytes)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => baixarBackup(b.nome)}
                    className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-700 px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600"
                  >
                    <Download size={14} /> Baixar
                  </button>
                  <button
                    onClick={() => apagarBackup(b.nome)}
                    className="text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400"
                    title="Apagar backup"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
            {backups.length === 0 && (
              <li className="py-3 text-center text-slate-400 dark:text-slate-500">Nenhum backup gerado ainda.</li>
            )}
          </ul>

          <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">
            Recomendado: baixe os backups periodicamente e guarde-os fora da VPS (seu computador ou um servico de nuvem),
            para o caso do servidor ter algum problema. Veja tambem <code>database/README.md</code> para o metodo via terminal.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm">
          <h2 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Backup do banco de dados</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Apenas administradores podem gerar e baixar backups.</p>
        </div>
      )}
    </div>
  );
}

