import { ReactNode } from 'react';
import { X } from 'lucide-react';

export function Modal({
  aberto,
  titulo,
  onClose,
  children,
  largura = 'max-w-lg',
}: {
  aberto: boolean;
  titulo: string;
  onClose: () => void;
  children: ReactNode;
  largura?: string;
}) {
  if (!aberto) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className={`w-full ${largura} rounded-xl bg-white dark:bg-slate-800 shadow-xl`}>
        <div className="flex items-center justify-between border-b px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">{titulo}</h2>
          <button onClick={onClose} className="rounded-full p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700">
            <X size={18} />
          </button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
