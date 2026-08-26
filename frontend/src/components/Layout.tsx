import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Sidebar } from './Sidebar';

export function Layout() {
  const [sidebarAberta, setSidebarAberta] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar aberta={sidebarAberta} onFechar={() => setSidebarAberta(false)} />
      <div className="flex-1">
        <header className="flex items-center gap-3 border-b dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 lg:hidden">
          <button onClick={() => setSidebarAberta(true)} className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-700">
            <Menu size={20} />
          </button>
          <span className="font-semibold text-slate-800 dark:text-slate-100">Controle de Estoque</span>
        </header>
        <main className="p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
