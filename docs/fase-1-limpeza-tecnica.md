# Fase 1 — limpeza técnica, banco e migrations

**Data:** 2026-12-01  
**Escopo:** preparação não destrutiva para homologação. Nenhuma migration foi marcada como aplicada e nenhum dado remoto foi alterado.

## Verificações executadas

- `npm run env:check`
- `npm run db:inventory`
- `npm run db:status`
- `npm run db:verify`
- `npm run db:repair`
- `npm run supabase:health`
- `npm run lint`
- `npm run typecheck`
- `npm run build`
- `npm test`
- varredura de migrations por `DROP`, `TRUNCATE`, `DELETE FROM` e adaptadores SQLite.

## Resultado local

- 78 migrations locais, da 001 à 078.
- 0 versões numeradas duplicadas.
- 0 operações destrutivas detectadas nas migrations.
- nenhum adaptador SQLite em runtime.
- lint aprovado em 70 arquivos.
- typecheck aprovado em 101 arquivos.
- build aprovado.
- 131 testes aprovados, 0 falhas, 0 ignorados.
- `supabase:health` responde HTTP 200 pelo REST configurado.

As 12 redefinições de funções reportadas pelo inventário são versões posteriores de funções (`CREATE OR REPLACE`) usadas para endurecer ou ampliar comportamento. Elas não foram removidas nem consolidadas automaticamente porque a ordem histórica precisa ser preservada e a confirmação deve ocorrer no PostgreSQL remoto.

## Resultado remoto

A verificação remota completa permanece bloqueada:

1. `DATABASE_URL` não está configurada.
2. `psql`, `pg_isready` e o binário Supabase não estão disponíveis neste ambiente.
3. O CLI autenticado não lista o projeto configurado `ovqjsrtjfonacmegjpzp`; lista outros projetos.
4. A migration 061 apresenta divergência de checksum no histórico REST limitado.
5. As migrations 062–078 não podem ser confirmadas por PostgreSQL.
6. O bucket privado `integralone-documents` não existe no projeto configurado (`404 NoSuchBucket`), conforme verificação REST autenticada anterior.
7. Sem conexão administrativa não é possível confirmar tabelas, foreign keys, índices, constraints, RLS, policies, funções e triggers.

O REST foi usado somente para healthcheck e leitura limitada. Não foi tratado como prova de aplicação de migration, RLS ou integridade.

## Limpeza realizada e não realizada

Não foram apagados arquivos, migrations, dados ou funções históricas. Há variantes UI e artefatos gerados na árvore local; removê-los sem confirmar imports e pipeline de build poderia quebrar rotas ou perder evidência. A limpeza definitiva deve ser feita depois da matriz de referências, preferencialmente em commit separado:

- consolidar variantes `*-fixed`, `*-final`, `*-sanitized` e scripts experimentais somente após provar qual implementação é carregada;
- separar ou excluir bundles SQL, screenshots e logs gerados que não participem do deploy;
- revisar as redefinições de funções no PostgreSQL e manter somente uma cadeia histórica por função;
- manter migrations históricas imutáveis e criar somente correções novas.

## Próximas ações obrigatórias

1. Confirmar se `ovqjsrtjfonacmegjpzp` é o projeto remoto correto.
2. Autenticar o CLI na conta proprietária ou corrigir `SUPABASE_URL` e `SUPABASE_PROJECT_REF`.
3. Configurar `DATABASE_URL` administrativa segura, sem registrar o segredo.
4. Executar `db:status` e resolver a divergência da 061 por decisão documentada; não editar a migration histórica.
5. Aplicar somente migrations realmente pendentes e confirmar cada uma na tabela de histórico PostgreSQL.
6. Confirmar 062–078, especialmente schema da Agenda, dependências ISO e bucket privado.
7. Executar `db:verify` e testes bilaterais de RLS/Storage com dois tenants.
8. Somente após isso, remover/quarentenar código morto e artefatos, em commit separado e com regressão.

## Conclusão

A base local está limpa e passa os gates técnicos. A integridade do banco remoto e a aplicação das migrations continuam sem confirmação por falta de acesso PostgreSQL ao projeto correto. A correção não pode ser simulada por REST nem por alteração local.
