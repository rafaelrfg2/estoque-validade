# Sistema de Cadastro e Controle de Produtos, Estoque e Datas de Validade

Sistema web completo para controle de produtos cujas unidades físicas podem ter
datas de validade diferentes entre si (controle individual ou por lote), com
cálculo automático de estoque, lógica **FEFO** (First Expire, First Out) nas
saídas, alertas de vencimento configuráveis, dashboard, relatórios exportáveis
e importação/exportação via Excel/CSV.

## Arquitetura

```
estoque-validade/
├── backend/     -> API REST em Node.js + TypeScript + Express + Prisma (PostgreSQL)
├── frontend/    -> Aplicação React + TypeScript + Tailwind CSS (Vite)
├── database/    -> Scripts de apoio (backup/restore) e observações sobre o schema
├── docs/        -> Documentação complementar
└── docker-compose.yml  -> Sobe banco + backend + frontend prontos para produção
```

- **Frontend:** React + TypeScript + Tailwind CSS
- **Backend:** Node.js + TypeScript + Express (API REST)
- **Banco de dados:** PostgreSQL, acessado via Prisma ORM
- **Autenticação:** JWT, com perfis `ADMINISTRADOR` e `USUARIO`

---

## 1. Requisitos

- Node.js 20 ou superior
- PostgreSQL 14 ou superior (local, em container Docker, ou gerenciado)
- npm 10 ou superior
- (Opcional, mas recomendado para deploy) Docker e Docker Compose

---

## 2. Rodando em desenvolvimento local

### 2.1. Banco de dados

Suba um PostgreSQL local (exemplo rápido via Docker, se preferir não instalar o Postgres na máquina):

```bash
docker run --name estoque-db -e POSTGRES_USER=estoque_user \
  -e POSTGRES_PASSWORD=estoque_senha -e POSTGRES_DB=estoque_validade \
  -p 5432:5432 -d postgres:16-alpine
```

### 2.2. Backend

```bash
cd backend
cp .env.example .env
# Edite o .env se necessário (principalmente JWT_SECRET em produção)

npm install
npx prisma generate         # gera o Prisma Client a partir do schema
npx prisma migrate dev --name init   # cria as tabelas no banco
npm run seed                # cria usuario admin, categorias, unidades e locais padrao

npm run dev                 # inicia a API em http://localhost:3333
```

Ao final do `npm run seed`, o terminal mostra o e-mail e a senha do usuário
administrador criado (por padrão, os valores definidos em `ADMIN_EMAIL` e
`ADMIN_PASSWORD` no `.env`).

### 2.3. Frontend

Em outro terminal:

```bash
cd frontend
cp .env.example .env
# Confira se VITE_API_URL aponta para o backend (padrao: http://localhost:3333/api)

npm install
npm run dev                 # inicia em http://localhost:5173
```

Acesse `http://localhost:5173`, faça login com o usuário administrador criado
pelo seed, e o sistema estará pronto para uso.

---

## 3. Variáveis de ambiente

### Backend (`backend/.env`, veja `backend/.env.example`)

| Variável | Descrição |
|---|---|
| `DATABASE_URL` | String de conexão do PostgreSQL |
| `PORT` | Porta da API (padrão `3333`) |
| `JWT_SECRET` | Segredo usado para assinar os tokens JWT — **troque em produção** |
| `JWT_EXPIRES_IN` | Validade do token (padrão `8h`) |
| `FRONTEND_ORIGIN` | Origem permitida pelo CORS (URL do frontend) |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Dados do usuário administrador criado pelo `npm run seed` |

### Frontend (`frontend/.env`, veja `frontend/.env.example`)

| Variável | Descrição |
|---|---|
| `VITE_API_URL` | URL base da API (ex: `http://localhost:3333/api`) |

---

## 4. Estrutura de dados (resumo)

- **Produto**: cadastrado uma única vez (código, nome, categoria, unidade de
  medida, estoque mínimo/máximo). O estoque atual **nunca é digitado
  manualmente** — é sempre calculado a partir dos lotes ativos.
- **Lote** (tabela `lotes`): representa um grupo de unidades com a **mesma
  validade**. Uma unidade com validade própria é simplesmente um lote com
  quantidade = 1 (isso é o que a tela "Cadastrar individualmente" faz nos
  bastidores). É aqui que moram a validade, o número do lote, o local de
  armazenamento e a quantidade.
- **Movimentação**: todo evento de entrada, saída, ajuste ou transferência é
  registrado permanentemente (nunca apagado), para fins de auditoria.
- **Configuração**: pares chave/valor administráveis pela tela de
  Configurações (dias para os alertas de vencimento, estoque padrão, permitir
  ou não estoque negativo).

### Lógica FEFO

Ao registrar uma saída, o backend busca os lotes do produto **ainda dentro da
validade**, ordenados pela data de validade mais próxima primeiro, e retira a
quantidade solicitada lote a lote até completar o pedido — exatamente como
descrito na seção de regras de negócio da especificação original. Lotes
vencidos não são considerados como estoque disponível, mas continuam
registrados no sistema (nunca excluídos).

---

## 5. Deploy em VPS

Existem duas formas de publicar o sistema.

### 5.1. Opção recomendada: Docker Compose

Na raiz do projeto:

```bash
cp backend/.env.example backend/.env
# edite backend/.env: troque JWT_SECRET, ajuste FRONTEND_ORIGIN se necessario

docker compose up -d --build
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npm run seed
```

Isso sobe três containers:
- `db` — PostgreSQL persistente (volume `db_data`)
- `backend` — API na porta `3333`
- `frontend` — build estático servido por Nginx na porta `8080` (o Nginx já
  encaminha `/api` para o backend, então você pode publicar só a porta `8080`
  atrás de um proxy reverso/domínio)

Para atualizar o sistema depois de alterações no código:

```bash
git pull
docker compose up -d --build
docker compose exec backend npx prisma migrate deploy
```

### 5.2. Opção manual (sem Docker)

1. Instale Node.js 20+ e PostgreSQL no servidor.
2. Copie o projeto para o servidor (`git clone` ou upload).
3. Configure `backend/.env` com as credenciais reais do banco e um
   `JWT_SECRET` forte.
4. Backend:
   ```bash
   cd backend
   npm install
   npx prisma generate
   npx prisma migrate deploy
   npm run seed        # apenas na primeira vez
   npm run build
   npm start            # ou use pm2 / systemd para manter o processo vivo
   ```
5. Frontend:
   ```bash
   cd frontend
   npm install
   npm run build         # gera a pasta dist/
   ```
   Sirva o conteúdo de `frontend/dist` com Nginx, Apache ou qualquer servidor
   de arquivos estáticos, configurando um proxy reverso de `/api` para a porta
   do backend (`3333`).
6. Configure HTTPS (ex: Certbot/Let's Encrypt) no proxy reverso.

---

## 6. Backup e restauração

Existem duas formas de fazer backup do banco de dados:

### 6.1. Pela própria interface do sistema (recomendado no dia a dia)

Qualquer administrador pode ir em **Configurações → Backup do banco de dados** e clicar em
"Gerar backup agora". O sistema roda o `pg_dump` internamente, guarda o arquivo em um volume
Docker persistente (sobrevive a reinicializações dos containers) e permite baixar ou apagar
cada backup diretamente pela tela — sem precisar entrar no terminal da VPS.

⚠️ Os backups ficam guardados **dentro da VPS**. Para proteção real contra perda total do
servidor, baixe os arquivos periodicamente para o seu computador ou envie para um serviço de
nuvem (Google Drive, etc.).

### 6.2. Via terminal (scripts de apoio)

Veja `database/README.md` e os scripts `database/backup.sh` /
`database/restore.sh`. Resumo rápido:

```bash
# Backup manual
DB_PASSWORD=estoque_senha ./database/backup.sh

# Restaurar um backup
DB_PASSWORD=estoque_senha ./database/restore.sh database/backups/backup_estoque_validade_AAAAMMDD_HHMMSS.sql.gz
```

Para backup automático (cron), agende a execução do `backup.sh` no
crontab do servidor, por exemplo todo dia às 2h da manhã:

```
0 2 * * * cd /caminho/para/estoque-validade && DB_PASSWORD=estoque_senha ./database/backup.sh >> /var/log/estoque-backup.log 2>&1
```

---

## 7. Atualização do sistema

1. Faça backup do banco antes de qualquer atualização (`database/backup.sh`).
2. Atualize o código (`git pull` ou substitua os arquivos).
3. Backend: `npm install && npx prisma migrate deploy && npm run build`, depois reinicie o processo.
4. Frontend: `npm install && npm run build`, depois republique a pasta `dist`.
5. Se estiver usando Docker Compose: `docker compose up -d --build` seguido de `docker compose exec backend npx prisma migrate deploy`.

---

## 8. Principais funcionalidades implementadas

- CRUD completo de produtos, categorias, unidades de medida e locais de armazenamento.
- **Código interno do produto gerado automaticamente** pelo backend (numérico, incremental, começando em 1) — não é digitado pelo usuário.
- Controle de validade em dois modos: **por lote** (N unidades com a mesma validade) e **individual** (cada unidade com sua própria validade).
- Cadastro rápido de validades (tela "Estoque").
- Cálculo automático de estoque a partir dos lotes (nunca digitado manualmente).
- Saída de estoque com lógica **FEFO** automática.
- Ajustes manuais e transferências entre locais, todos registrados como movimentação.
- Classificação automática de status de validade (vencido, vence hoje, crítico, alerta, atenção, válido), com limites configuráveis pelo administrador.
- Tela de Controle de Validades com filtros avançados (status, categoria, unidade, local, lote) e ordenação, incluindo o atalho "Mais próximos do vencimento".
- Dashboard com cards e gráficos (produtos por categoria, situação das validades, produtos com maior estoque) e lista de alertas dos itens mais críticos.
- Módulo de Movimentações com histórico completo e filtros (produto, tipo, usuário, período) — nada é apagado, apenas registrado.
- Relatórios de estoque, vencidos, próximos do vencimento (7/15/30/60/90 dias) e movimentações, todos exportáveis em **CSV, Excel e PDF**.
- Importação de produtos/estoque via Excel/CSV com tela de prévia mostrando erros antes de confirmar.
- Autenticação JWT com dois perfis (Administrador e Usuário) e permissões diferenciadas.
- **Cada usuário pode trocar a própria senha** pela Sidebar (ícone de chave), sem precisar de um administrador.
- **Administrador pode alterar a permissão de um usuário** (Usuário ↔ Administrador) e ativar/desativar usuários a qualquer momento pela tela de Cadastros.
- **Tela de Cadastros**: itens ativos sempre aparecem primeiro na lista; itens desativados vão para o fim, com um botão "Reativar" visível.
- **Backup real pelo sistema**: administradores podem gerar, listar, baixar e apagar backups do banco de dados (`pg_dump`) diretamente pela tela de Configurações, sem precisar do terminal.
- **Tema claro/escuro**: alternância pelo ícone de sol/lua na Sidebar, com preferência salva no navegador e tema escuro em tons de cinza elegantes.
- **Central de Ajuda com FAQ completo**: uma tela dedicada explicando o funcionamento de cada módulo do sistema (produtos, validades, FEFO, movimentações, cadastros, backup, tema, senha, etc.), com busca e perguntas expansíveis.
- **Interface otimizada para celular**: tabelas mais importantes (Produtos, Validades, Movimentações, Lotes do produto) viram cartões empilhados em telas pequenas em vez de tabelas com rolagem lateral; campos de formulário não disparam mais o zoom automático do iPhone; botões de ação se reorganizam para não ficar apertados.
- Interface responsiva (desktop, tablet e celular) com sidebar lateral e cores de status (🔴🟠🟡🟢).

## 9. Limitações conhecidas / próximos passos sugeridos

- A exportação em PDF usa uma tabela textual simples (via `pdfkit`); para um
  layout com timbre/logotipo, vale customizar o template em
  `backend/src/routes/relatorios.routes.ts`.
- A impressão direta das listagens (Ctrl+P do navegador) já funciona bem por
  ser HTML responsivo, mas um layout de impressão dedicado em CSS `@media
  print` pode ser adicionado si desejado.
- O `docker-compose.yml` não inclui HTTPS — em produção, coloque um proxy
  reverso (Nginx/Traefik) com Let's Encrypt na frente do serviço `frontend`.
- Testes automatizados (unitários/integração) não foram incluídos nesta
  entrega e são um bom próximo passo, especialmente para a lógica de FEFO e
  cálculo de estoque.
