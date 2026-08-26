# Banco de dados

Este sistema usa **PostgreSQL** e o schema oficial fica em `backend/prisma/schema.prisma`.
O jeito recomendado de criar/atualizar as tabelas é sempre via Prisma Migrate (veja o README
principal do projeto), e não editando o banco manualmente.

Este diretorio contem apenas material de apoio:

- `backup.sh` - script de exemplo para gerar backup do banco com `pg_dump`.
- `restore.sh` - script de exemplo para restaurar um backup.

## Gerando as tabelas pela primeira vez

Dentro da pasta `backend`:

```bash
npx prisma migrate deploy   # aplica as migracoes existentes (producao)
# ou, em desenvolvimento, para criar uma nova migracao a partir do schema:
npx prisma migrate dev --name init
```

## Populando dados iniciais (usuario admin, unidades, categorias, locais e configuracoes)

```bash
npm run seed
```
