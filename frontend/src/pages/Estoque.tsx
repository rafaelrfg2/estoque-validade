import { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { api } from '../api/client';
import type { Local, Produto } from '../types';

interface LinhaPreview {
  indice: number;
  linha: any;
  erros: string[];
  valido: boolean;
}

export function Estoque() {
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [locais, setLocais] = useState<Local[]>([]);

  const [modo, setModo] = useState<'lote' | 'individual'>('lote');
  const [produtoId, setProdutoId] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [dataValidade, setDataValidade] = useState('');
  const [numeroLote, setNumeroLote] = useState('');
  const [dataEntrada, setDataEntrada] = useState(new Date().toISOString().slice(0, 10));
  const [localId, setLocalId] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const [quantidadeIndividual, setQuantidadeIndividual] = useState('1');
  const [datasIndividuais, setDatasIndividuais] = useState<string[]>(['']);

  // Importacao
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [preview, setPreview] = useState<LinhaPreview[] | null>(null);
  const [importando, setImportando] = useState(false);

  useEffect(() => {
    api.get('/produtos', { params: { status: 'ativo' } }).then((r) => setProdutos(r.data));
    api.get('/cadastros/locais').then((r) => setLocais(r.data));
  }, []);

  function ajustarQuantidadeIndividual(qtd: string) {
    setQuantidadeIndividual(qtd);
    const n = Math.max(1, Number(qtd) || 1);
    setDatasIndividuais((atual) => {
      const novo = [...atual];
      while (novo.length < n) novo.push('');
      return novo.slice(0, n);
    });
  }

  async function salvarLote() {
    setErro('');
    setMensagem('');
    if (!produtoId || !quantidade || !dataValidade) {
      setErro('Selecione o produto e informe quantidade e validade.');
      return;
    }
    setSalvando(true);
    try {
      await api.post('/lotes/cadastro-rapido', {
        produtoId: Number(produtoId),
        quantidade: Number(quantidade),
        dataValidade,
        numeroLote: numeroLote || undefined,
        dataEntrada,
        localId: localId ? Number(localId) : undefined,
      });
      setMensagem('Estoque adicionado com sucesso.');
      setQuantidade('');
      setDataValidade('');
      setNumeroLote('');
    } catch (e: any) {
      setErro(e.response?.data?.message || 'Erro ao salvar.');
    } finally {
      setSalvando(false);
    }
  }

  async function salvarIndividual() {
    setErro('');
    setMensagem('');
    const datasValidas = datasIndividuais.filter(Boolean);
    if (!produtoId || datasValidas.length !== datasIndividuais.length || datasValidas.length === 0) {
      setErro('Selecione o produto e preencha todas as datas.');
      return;
    }
    setSalvando(true);
    try {
      await api.post('/lotes/cadastro-individual', {
        produtoId: Number(produtoId),
        datasValidade: datasValidas,
        dataEntrada,
        localId: localId ? Number(localId) : undefined,
      });
      setMensagem('Unidades cadastradas com sucesso.');
      setDatasIndividuais(['']);
      setQuantidadeIndividual('1');
    } catch (e: any) {
      setErro(e.response?.data?.message || 'Erro ao salvar.');
    } finally {
      setSalvando(false);
    }
  }

  async function enviarPreview() {
    if (!arquivo) return;
    const formData = new FormData();
    formData.append('arquivo', arquivo);
    const { data } = await api.post('/importacao/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setPreview(data.linhas);
  }

  async function confirmarImportacao() {
    if (!preview) return;
    setImportando(true);
    try {
      const linhasValidas = preview.filter((p) => p.valido).map((p) => p.linha);
      await api.post('/importacao/confirmar', { linhas: linhasValidas });
      setMensagem('Importacao concluida.');
      setPreview(null);
      setArquivo(null);
    } finally {
      setImportando(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-800 dark:text-slate-100">Estoque - Cadastro rapido de validades</h1>

      <div className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm">
        <div className="mb-4 flex gap-2 text-sm">
          <button onClick={() => setModo('lote')} className={`rounded-lg px-3 py-1.5 ${modo === 'lote' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}>
            Por lote (mesma validade)
          </button>
          <button onClick={() => setModo('individual')} className={`rounded-lg px-3 py-1.5 ${modo === 'individual' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}>
            Cadastrar individualmente
          </button>
        </div>

        <div className="mb-4">
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Produto *</label>
          <select value={produtoId} onChange={(e) => setProdutoId(e.target.value)} className="w-full max-w-md rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100">
            <option value="">Selecione o produto</option>
            {produtos.map((p) => (
              <option key={p.id} value={p.id}>{p.nome} ({p.codigo})</option>
            ))}
          </select>
        </div>

        {modo === 'lote' ? (
          <div className="grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Quantidade *</label>
              <input type="number" min={1} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Data de validade *</label>
              <input type="date" value={dataValidade} onChange={(e) => setDataValidade(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Lote (opcional)</label>
              <input value={numeroLote} onChange={(e) => setNumeroLote(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Data de entrada</label>
              <input type="date" value={dataEntrada} onChange={(e) => setDataEntrada(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Local</label>
              <select value={localId} onChange={(e) => setLocalId(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100">
                <option value="">Nao informado</option>
                {locais.map((l) => (
                  <option key={l.id} value={l.id}>{l.nome}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              {erro && <p className="mb-2 text-sm text-red-600">{erro}</p>}
              {mensagem && <p className="mb-2 text-sm text-emerald-600">{mensagem}</p>}
              <button onClick={salvarLote} disabled={salvando} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60">
                {salvando ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        ) : (
          <div className="max-w-md space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Quantidade de unidades</label>
              <input type="number" min={1} value={quantidadeIndividual} onChange={(e) => ajustarQuantidadeIndividual(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100" />
            </div>
            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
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
            {mensagem && <p className="text-sm text-emerald-600">{mensagem}</p>}
            <button onClick={salvarIndividual} disabled={salvando} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60">
              {salvando ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        )}
      </div>

      <div className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Importar produtos via Excel/CSV</h2>
        <div className="flex flex-wrap items-center gap-3">
          <input type="file" accept=".csv,.xlsx,.xls" onChange={(e) => setArquivo(e.target.files?.[0] ?? null)} className="text-sm" />
          <button onClick={enviarPreview} disabled={!arquivo} className="flex items-center gap-2 rounded-lg bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-800 disabled:opacity-50">
            <Upload size={16} /> Gerar previa
          </button>
        </div>

        {preview && (
          <div className="mt-4">
            <p className="mb-2 text-sm text-slate-600 dark:text-slate-300">
              {preview.filter((p) => p.valido).length} linha(s) validas de {preview.length}.
            </p>
            <div className="max-h-72 overflow-auto rounded-lg border dark:border-slate-700">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-left uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-2 py-1">#</th>
                    <th className="px-2 py-1">Codigo</th>
                    <th className="px-2 py-1">Nome</th>
                    <th className="px-2 py-1">Erros</th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-slate-700">
                  {preview.map((p) => (
                    <tr key={p.indice} className={p.valido ? '' : 'bg-red-50'}>
                      <td className="px-2 py-1">{p.indice}</td>
                      <td className="px-2 py-1">{p.linha.codigo}</td>
                      <td className="px-2 py-1">{p.linha.nome}</td>
                      <td className="px-2 py-1 text-red-600">{p.erros.join('; ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              onClick={confirmarImportacao}
              disabled={importando || preview.every((p) => !p.valido)}
              className="mt-3 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {importando ? 'Importando...' : 'Confirmar importacao das linhas validas'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
