import { Router } from 'express';
import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { asyncHandler } from '../utils/asyncHandler';
import { authMiddleware, somenteAdministrador } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const execFileAsync = promisify(execFile);

const router = Router();
router.use(authMiddleware, somenteAdministrador);

// Pasta onde os arquivos de backup ficam guardados dentro do container do backend.
// É mapeada para um volume Docker (veja docker-compose.yml) para sobreviver a reinicializacoes.
const PASTA_BACKUPS = process.env.BACKUP_DIR || path.join(__dirname, '..', '..', 'backups');

function garantirPastaBackups() {
  if (!fs.existsSync(PASTA_BACKUPS)) {
    fs.mkdirSync(PASTA_BACKUPS, { recursive: true });
  }
}

function nomeArquivoValido(nome: string): boolean {
  // Evita acesso a outros arquivos do sistema (path traversal): so aceita o padrao gerado por nós
  return /^backup_\d{8}_\d{6}\.sql$/.test(nome);
}

function parseDatabaseUrl(url: string) {
  const match = url.match(/^postgresql:\/\/([^:]+):([^@]*)@([^:/]+):(\d+)\/([^?]+)/);
  if (!match) throw new AppError('DATABASE_URL em formato inesperado, nao foi possivel gerar o backup.', 500);
  const [, usuario, senha, host, porta, banco] = match;
  return { usuario, senha, host, porta, banco };
}

// GET /backup - lista os backups ja gerados, mais recente primeiro
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    garantirPastaBackups();
    const arquivos = fs
      .readdirSync(PASTA_BACKUPS)
      .filter((nome) => nomeArquivoValido(nome))
      .map((nome) => {
        const caminho = path.join(PASTA_BACKUPS, nome);
        const stat = fs.statSync(caminho);
        return { nome, tamanhoBytes: stat.size, criadoEm: stat.mtime };
      })
      .sort((a, b) => b.criadoEm.getTime() - a.criadoEm.getTime());

    res.json(arquivos);
  }),
);

// POST /backup - gera um novo backup agora (pg_dump)
router.post(
  '/',
  asyncHandler(async (_req, res) => {
    garantirPastaBackups();
    const { usuario, senha, host, porta, banco } = parseDatabaseUrl(process.env.DATABASE_URL || '');

    const agora = new Date();
    const carimbo = agora.toISOString().replace(/[-:]/g, '').replace('T', '_').slice(0, 15);
    const nomeArquivo = `backup_${carimbo}.sql`;
    const caminhoArquivo = path.join(PASTA_BACKUPS, nomeArquivo);

    try {
      const { stdout } = await execFileAsync(
        'pg_dump',
        ['-h', host, '-p', porta, '-U', usuario, '-d', banco, '--no-owner', '--no-privileges'],
        { env: { ...process.env, PGPASSWORD: senha }, maxBuffer: 1024 * 1024 * 100 },
      );
      fs.writeFileSync(caminhoArquivo, stdout);
    } catch (erro: any) {
      throw new AppError(`Falha ao gerar backup: ${erro.message}`, 500);
    }

    const stat = fs.statSync(caminhoArquivo);
    res.status(201).json({ nome: nomeArquivo, tamanhoBytes: stat.size, criadoEm: stat.mtime });
  }),
);

// GET /backup/:nome/download - baixa um backup especifico
router.get(
  '/:nome/download',
  asyncHandler(async (req, res) => {
    const { nome } = req.params;
    if (!nomeArquivoValido(nome)) throw new AppError('Nome de arquivo invalido.', 400);

    const caminho = path.join(PASTA_BACKUPS, nome);
    if (!fs.existsSync(caminho)) throw new AppError('Backup nao encontrado.', 404);

    res.download(caminho, nome);
  }),
);

// DELETE /backup/:nome - remove um backup antigo
router.delete(
  '/:nome',
  asyncHandler(async (req, res) => {
    const { nome } = req.params;
    if (!nomeArquivoValido(nome)) throw new AppError('Nome de arquivo invalido.', 400);

    const caminho = path.join(PASTA_BACKUPS, nome);
    if (fs.existsSync(caminho)) fs.unlinkSync(caminho);
    res.status(204).send();
  }),
);

export default router;
