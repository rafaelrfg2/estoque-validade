import { useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { api } from '../api/client';

const RELATORIOS = [
  { id: 'estoque', label: 'Relatorio de estoque', endpoint: '/relatorios/estoque' },
  { id: 'vencidos', label: 'Relatorio de produtos vencidos', endpoint: '/relatorios/vencidos' },
  { id: 'proximos-vencimento', label: 'Produtos proximos do vencimento', endpoint: '/relatorios/proximos-vencimento' },
  { id: 'movimentacoes', label: 'Relatorio de movimentacoes', endpoint: '/relatorios/movimentacoes' },
];

export function Relatorios() {
  const [dias, setDias] = useState('30');
  const [baixando, setBaixando] = useState<string | null>(null);

  async function baixar(endpoint: string, formato: 'csv' | 'excel' | 'pdf', extra?: Record<string, string>) {
    setBaixando(endpoint + formato);
    try {
      const params: Record<string, string> = { formato, ...extra };
      const response = await api.get(endpoint, { params, responseType: 'blob' });
      const extensao = formato === 'excel' ? 'xlsx' : formato;
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${endpoint.split('/').pop()}.${extensao}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      setBaixando(null);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-slate-800 dark:text-slate-100">Relatorios</h1>

      <div className="space-y-3">
        {RELATORIOS.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm">
            <div>
              <p className="font-medium text-slate-800 dark:text-slate-100">{r.label}</p>
              {r.id === 'proximos-vencimento' && (
                <div className="mt-2 flex items-center gap-2 text-sm">
                  <label className="text-slate-500 dark:text-slate-400">Periodo:</label>
                  <select value={dias} onChange={(e) => setDias(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-600 px-2 py-1 text-sm bg-white dark:bg-slate-900 dark:text-slate-100">
                    <option value="7">7 dias</option>
                    <option value="15">15 dias</option>
                    <option value="30">30 dias</option>
                    <option value="60">60 dias</option>
                    <option value="90">90 dias</option>
                  </select>
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <button
                disabled={baixando === r.endpoint + 'csv'}
                onClick={() => baixar(r.endpoint, 'csv', r.id === 'proximos-vencimento' ? { dias } : undefined)}
                className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600"
              >
                <Download size={14} /> CSV
              </button>
              <button
                disabled={baixando === r.endpoint + 'excel'}
                onClick={() => baixar(r.endpoint, 'excel', r.id === 'proximos-vencimento' ? { dias } : undefined)}
                className="flex items-center gap-1 rounded-lg bg-emerald-100 px-3 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-200 dark:hover:bg-emerald-800/40"
              >
                <FileSpreadsheet size={14} /> Excel
              </button>
              <button
                disabled={baixando === r.endpoint + 'pdf'}
                onClick={() => baixar(r.endpoint, 'pdf', r.id === 'proximos-vencimento' ? { dias } : undefined)}
                className="flex items-center gap-1 rounded-lg bg-red-100 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-200 dark:hover:bg-red-800/40"
              >
                <FileText size={14} /> PDF
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
