# Release readiness — Integral One V2

## Decisão atual

**NÃO PRONTO PARA HOMOLOGAÇÃO AMPLA OU PRODUÇÃO.**

## Checklist

| Critério | Resultado | Evidência |
|---|---|---|
| Lint | Aprovado | `npm run lint` |
| Typecheck | Aprovado | `npm run typecheck` |
| Build | Aprovado | `npm run build` |
| Testes locais | Parcial | 82/82 unitários/integrados; E2E completo 5/15 na execução de 2026-11-19 |
| Migrations 029/032 | Pendente remoto | `db:status` lista quatro tabelas ausentes |
| Migration 033/035 | Pendente de aplicação/confirmação | função de auditoria remota causou 503 histórico |
| RLS | Pendente de confirmação autenticada | catálogo/policies não verificáveis pelo runner atual |
| Storage | Pendente de confirmação autenticada | bucket não verificável via REST anônimo |
| Perfis independentes | Pendente | faltam identidades remotas independentes |
| Projetos/agenda | Pendente | fluxo remoto teve HTTP 503 |
| PDF/e-mail | Pendente | implementação/provedor real não comprovados |
| Deploy de homologação | Pendente | URL publicada e logs não comprovados |

## Bloqueio objetivo

O bloqueio imediato é externo: acesso autenticado ao catálogo/Storage do Supabase e criação de Tenant B/identidades independentes. A ação mínima está em `docs/corrective-action-plan.md`.
