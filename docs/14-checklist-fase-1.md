# Integral One V2 — Checklist da Fase 1

| Critério | Estado | Evidência |
|---|---|---|
| Projeto V2 isolado | APROVADO | Raiz e imports auditados |
| Migrations locais | APROVADO | `npm run migrate` em banco temporário |
| Auth/sessão local | APROVADO | `npm test` e E2E de navegador anterior |
| Backend RBAC | APROVADO | Testes de permissão e UI operacional |
| Interface administrativa | APROVADO | UI real de conta, organização, membros, perfis e segurança |
| Lint/typecheck/build | APROVADO | Comandos executados |
| PostgreSQL acessível | BLOQUEADO | Sem credencial, cliente, Docker ou Supabase CLI |
| RLS remoto validado | BLOQUEADO | Depende do item anterior |
| Provedor de e-mail | BLOQUEADO | Variáveis ausentes |
| Recuperação real por e-mail | BLOQUEADO | Endpoint retorna 503 sem sucesso artificial |
| E2E com dois tenants e recurso de negócio | NÃO CONFIRMADO | Fase 1 ainda não possui recurso de negócio |

## Comandos locais

```powershell
npm run env:check
npm test
npm run typecheck
npm run lint
npm run build
```

## Decisão

`FASE 1C PARCIAL — código validado; pendências externas registradas`.

Não aprovar a fundação para homologação/produção até executar RLS em PostgreSQL/Supabase e recuperação real de senha com provedor autorizado.
