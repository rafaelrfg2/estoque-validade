import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  CalendarClock,
  Boxes,
  ArrowLeftRight,
  FileBarChart,
  Settings,
  ClipboardList,
  LogOut,
  Sun,
  Moon,
  KeyRound,
  HelpCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { TrocarSenhaModal } from './TrocarSenhaModal';

const ITENS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, fim: true },
  { to: '/produtos', label: 'Produtos', icon: Package },
  { to: '/validades', label: 'Validades', icon: CalendarClock },
  { to: '/estoque', label: 'Estoque', icon: Boxes },
  { to: '/movimentacoes', label: 'Movimentacoes', icon: ArrowLeftRight },
  { to: '/relatorios', label: 'Relatorios', icon: FileBarChart },
  { to: '/cadastros', label: 'Cadastros', icon: ClipboardList },
  { to: '/configuracoes', label: 'Configuracoes', icon: Settings },
  { to: '/ajuda', label: 'Ajuda', icon: HelpCircle },
];

export function Sidebar({ aberta, onFechar }: { aberta: boolean; onFechar: () => void }) {
  const { usuario, logout } = useAuth();
  const { tema, alternarTema } = useTheme();
  const [modalSenhaAberto, setModalSenhaAberto] = useState(false);

  return (
    <>
      {aberta && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={onFechar} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-900 text-slate-100 transition-transform lg:static lg:translate-x-0 ${
          aberta ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-5 py-5">
          <div className="flex items-center gap-2">
            <Boxes className="text-brand-500" />
            <div>
              <p className="text-sm font-semibold leading-tight">Controle de Estoque</p>
              <p className="text-xs text-slate-400 leading-tight">e Validade</p>
            </div>
          </div>
          <button
            onClick={alternarTema}
            title={tema === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
            className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            {tema === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {ITENS.map(({ to, label, icon: Icon, fim }) => (
            <NavLink
              key={to}
              to={to}
              end={fim}
              onClick={onFechar}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-brand-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-800 px-4 py-4">
          <p className="truncate text-sm font-medium">{usuario?.nome}</p>
          <p className="truncate text-xs text-slate-400">{usuario?.perfil}</p>
          <button
            onClick={() => setModalSenhaAberto(true)}
            className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <KeyRound size={16} /> Alterar minha senha
          </button>
          <button
            onClick={logout}
            className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <LogOut size={16} /> Sair
          </button>
        </div>
      </aside>

      <TrocarSenhaModal aberto={modalSenhaAberto} onClose={() => setModalSenhaAberto(false)} />
    </>
  );
}
