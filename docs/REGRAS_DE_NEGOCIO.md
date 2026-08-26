# Regras de negócio — referência rápida

Este documento resume as regras de negócio centrais implementadas no sistema,
para consulta rápida por quem for manter ou evoluir o código.

## 1. Produto x Lote/Validade

- Um **produto** é cadastrado uma única vez (`produtos`).
- Cada **lote** (`lotes`) representa um grupo de unidades com a **mesma data
  de validade**. Uma unidade "individual" é apenas um lote com `quantidade = 1`.
- O **estoque atual** de um produto nunca é um campo digitado — é sempre a
  soma das quantidades dos lotes não vencidos e não esgotados
  (`calcularEstoqueAtual` em `backend/src/services/estoqueService.ts`).

## 2. Status de validade

Calculado a partir de `dataValidade - hoje` (`diasRestantes`), com limites
configuráveis pelo administrador (tabela `configuracoes`):

| Situação | Condição padrão |
|---|---|
| Vencido | `diasRestantes < 0` |
| Vence hoje | `diasRestantes == 0` |
| Crítico (🟠) | `0 < diasRestantes <= dias_alerta_critico` (padrão 7) |
| Alerta (🟡) | `diasRestantes <= dias_alerta` (padrão 30) |
| Atenção (🟡) | `diasRestantes <= dias_atencao` (padrão 60) |
| Válido (🟢) | acima disso |

Implementado em `backend/src/services/validadeService.ts`.

## 3. FEFO (First Expire, First Out)

Ao registrar uma **saída** (`POST /api/movimentacoes/saida`):

1. Busca todos os lotes do produto com status `DISPONIVEL`, quantidade > 0 e
   **dentro da validade** (lotes vencidos não entram na lógica de saída
   normal).
2. Ordena por `dataValidade` crescente (o que vence primeiro é o primeiro a
   sair).
3. Consome a quantidade solicitada lote a lote, até completar o pedido ou
   esgotar o estoque disponível.
4. Se o total disponível for menor que o solicitado, a operação falha — a
   menos que a configuração `permitir_estoque_negativo` esteja habilitada,
   caso em que o excedente é registrado como uma saída "solta" (sem lote
   vinculado).

Implementado em `registrarSaidaFEFO`, `backend/src/services/estoqueService.ts`.

## 4. Exclusão = desativação

Seguindo a regra de negócio nº 14 da especificação, produtos, categorias,
unidades e locais nunca são apagados de fato via `DELETE`: o campo `ativo` é
marcado como `false`. Isso preserva o histórico de movimentações e lotes
associados a eles.

## 5. Auditoria de movimentações

Toda entrada, saída, ajuste ou transferência gera um registro permanente na
tabela `movimentacoes`, vinculado ao usuário que a realizou (`usuarioId`).
Nenhuma rota do sistema apaga registros dessa tabela.

## 6. Perfis de acesso

- **ADMINISTRADOR**: acesso total (CRUD de produtos/categorias/unidades/locais,
  usuários, configurações, todas as movimentações).
- **USUARIO**: pode consultar produtos/estoque/validade e registrar
  movimentações (entradas, saídas, ajustes, transferências), mas não pode
  criar/editar cadastros estruturais nem gerenciar usuários ou configurações.

Middleware: `backend/src/middleware/auth.ts` (`authMiddleware` e
`somenteAdministrador`).
