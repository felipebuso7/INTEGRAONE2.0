# Dependências externas bloqueantes

**Data:** 2026-11-28

| Dependência | Evidência | Ação necessária |
|---|---|---|
| PostgreSQL administrativo | `DATABASE_URL` ausente; `psql` e `pg_isready` ausentes | configurar conexão segura do projeto Supabase confirmado |
| Supabase CLI | CLI disponível via `npx supabase 3.4.0` e sessão autenticada; o projeto configurado não aparece nessa sessão | autenticar a conta que possui `ovqjsrtjfonacmegjpzp` ou corrigir `SUPABASE_PROJECT_REF`/`SUPABASE_URL` após confirmar o ambiente correto |
| Histórico remoto completo | REST não é suficiente; apenas 059–061 foram confirmadas no SQL Editor autenticado | configurar `DATABASE_URL` e rodar `npm run db:status`/`db:verify` para confirmar toda a cadeia |
| RLS/policies/constraints | `db:verify` não executa sem PostgreSQL | rodar verificação autenticada após migrations |
| Storage privado | REST anônimo não é prova | validar com sessões autenticadas e links assinados |
| Tenants A/B | E2E retorna mesmo `organization_id` | criar dois tenants e usuários independentes no projeto remoto correto |
| Docker local | binário disponível, daemon indisponível | iniciar daemon somente se PostgreSQL local for necessário |

O pipeline agora executa `npm run db:doctor`, carrega `.env.local`, compara `SUPABASE_PROJECT_REF` com o host configurado e confirma se o projeto está acessível pela sessão da CLI. Nenhuma dependência foi contornada com mock, Service Role inventada, fallback ou marcação artificial.
