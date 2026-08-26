#!/bin/bash
# Script de restauracao de backup do banco PostgreSQL.
# Uso: ./restore.sh caminho/para/backup.sql.gz
set -e

if [ -z "$1" ]; then
  echo "Uso: ./restore.sh caminho/para/backup.sql.gz"
  exit 1
fi

DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_USER="${DB_USER:-estoque_user}"
DB_NAME="${DB_NAME:-estoque_validade}"

echo "ATENCAO: isso ira sobrescrever os dados atuais do banco '$DB_NAME'."
read -p "Deseja continuar? (digite 'sim' para confirmar) " CONFIRMA
if [ "$CONFIRMA" != "sim" ]; then
  echo "Operacao cancelada."
  exit 0
fi

echo "Restaurando backup de $1 ..."
gunzip -c "$1" | PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME"

echo "Restauracao concluida."
