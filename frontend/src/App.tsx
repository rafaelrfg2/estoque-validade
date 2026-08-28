import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Produtos } from './pages/Produtos';
import { ProdutoDetalhe } from './pages/ProdutoDetalhe';
import { Validades } from './pages/Validades';
import { Estoque } from './pages/Estoque';
import { Movimentacoes } from './pages/Movimentacoes';
import { Relatorios } from './pages/Relatorios';
import { Cadastros } from './pages/Cadastros';
import { Configuracoes } from './pages/Configuracoes';
import { Ajuda } from './pages/Ajuda';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/produtos" element={<Produtos />} />
          <Route path="/produtos/:id" element={<ProdutoDetalhe />} />
          <Route path="/validades" element={<Validades />} />
          <Route path="/estoque" element={<Estoque />} />
          <Route path="/movimentacoes" element={<Movimentacoes />} />
          <Route path="/relatorios" element={<Relatorios />} />
          <Route path="/cadastros" element={<Cadastros />} />
          <Route path="/configuracoes" element={<Configuracoes />} />
          <Route path="/ajuda" element={<Ajuda />} />
        </Route>
      </Route>
    </Routes>
  );
}
