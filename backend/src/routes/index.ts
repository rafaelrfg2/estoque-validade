import { Router } from 'express';
import authRoutes from './auth.routes';
import produtosRoutes from './produtos.routes';
import lotesRoutes from './lotes.routes';
import movimentacoesRoutes from './movimentacoes.routes';
import dashboardRoutes from './dashboard.routes';
import relatoriosRoutes from './relatorios.routes';
import cadastrosRoutes from './cadastros.routes';
import configuracoesRoutes from './configuracoes.routes';
import importacaoRoutes from './importacao.routes';
import backupRoutes from './backup.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/produtos', produtosRoutes);
router.use('/lotes', lotesRoutes);
router.use('/movimentacoes', movimentacoesRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/relatorios', relatoriosRoutes);
router.use('/cadastros', cadastrosRoutes);
router.use('/configuracoes', configuracoesRoutes);
router.use('/importacao', importacaoRoutes);
router.use('/backup', backupRoutes);

export default router;
