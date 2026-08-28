import { useState, ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export function FaqItem({ pergunta, children }: { pergunta: string; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);

  return (
    <div className="border-b dark:border-slate-700 last:border-b-0">
      <button
        onClick={() => setAberto((a) => !a)}
        className="flex w-full items-center justify-between gap-3 py-3.5 text-left text-sm font-medium text-slate-800 dark:text-slate-100"
      >
        <span>{pergunta}</span>
        <ChevronDown
          size={18}
          className={`flex-shrink-0 text-slate-400 dark:text-slate-500 transition-transform ${aberto ? 'rotate-180' : ''}`}
        />
      </button>
      {aberto && (
        <div className="pb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300 space-y-2">
          {children}
        </div>
      )}
    </div>
  );
}

export function FaqSecao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm">
      <h2 className="mb-1 text-base font-semibold text-slate-800 dark:text-slate-100">{titulo}</h2>
      <div className="divide-y dark:divide-slate-700">{children}</div>
    </div>
  );
}
