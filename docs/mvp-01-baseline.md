# MVP-01 — Linha de base do core

Data da verificação: 2026-11-17

> **HISTÓRICO:** o rebaseline oficial atual está em `docs/00-visao-consolidada.md` até `docs/07-riscos-e-bloqueios.md`.

## Estado confirmado

- Runtime: Node.js com servidor HTTP e Supabase REST; não há adaptador SQLite importado pelo runtime.
- Persistência: `SUPABASE_URL`, `SUPABASE_PROJECT_REF` e `SUPABASE_ANON_KEY` estão configuradas localmente sem registrar valores.
- Saúde do Supabase REST: HTTP 200 confirmado por `npm run supabase:health`.
- Qualidade local: lint, typecheck, build e suíte automatizada executados sem falhas.
- Suíte automatizada: 73 aprovados, 1 teste ignorado por ausência de credenciais reais configuradas para aquele cenário.
- E2E: 11/11 fluxos aprovados em contextos reais, incluindo administração, Agenda, GED, LPU, contratos, medições, Portal, projetos e normas/implantações.
- Migrations 022–025: objetos acessíveis via REST, conforme `npm run db:status`.

## Pendências reais

| Prioridade | Item | Evidência | Ação necessária |
| --- | --- | --- | --- |
| P1 | Migration 027 não confirmada | `db:status`: ausente `organization_branding_history` | Aplicar a migration 027 no projeto Supabase correto e executar `db:verify`. |
| P1 | Migrations 028–029 não confirmadas | `db:status`: tabelas operacionais ausentes | Confirmar escopo de go-live e aplicar as migrations pendentes em ordem, sem DROP. |
| P1 | Verificação remota de Storage/policies | REST anônimo não pode confirmar Storage privado/policies | Executar verificação autenticada no Supabase com uma sessão real. |
| P2 | Login real do teste de integração | O teste específico não recebe as credenciais `INTEGRAL_ONE_TEST_*` exigidas pelo cenário | Injetar credenciais reais em canal seguro e repetir somente esse teste. |
| P3 | Documentação histórica | Há documentos antigos que mencionam SQLite como etapa histórica | Manter explicitamente como histórico; não representa o runtime atual. |

## Comandos executados

```text
npm run env:check
npm run supabase:health
npm run db:status
npm run db:verify
npm run lint
npm run typecheck
npm run build
npm test
npm run test:e2e
```

Nenhuma migration remota foi aplicada durante esta auditoria, pois não há mecanismo PostgreSQL/CLI configurado e a aplicação manual pelo Supabase exige sessão autenticada do proprietário.

## Veredito da baseline

O core local está saneado para continuar a validação, mas o MVP não está aprovado para go-live enquanto as pendências P1 remotas não forem aplicadas e confirmadas no Supabase.
