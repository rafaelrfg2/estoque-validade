#!/bin/bash
# Script de backup manual do banco PostgreSQL.
# Uso: ./backup.sh
#
# Requer as variaveis de ambiente (ou edite os valores abaixo):
#   DB_HOST, DB_PORT, DB_USER, DB_NAME
set -e

DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_USER="${DB_USER:-estoque_user}"
DB_NAME="${DB_NAME:-estoque_validade}"

DATA=$(date +%Y%m%d_%H%M%S)
DESTINO="backups"
mkdir -p "$DESTINO"

ARQUIVO="$DESTINO/backup_${DB_NAME}_${DATA}.sql.gz"

echo "Gerando backup em $ARQUIVO ..."
PGPASSWORD="$DB_PASSWORD" pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" | gzip > "$ARQUIVO"

echo "Backup concluido: $ARQUIVO"
