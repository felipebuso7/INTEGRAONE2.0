# Alocação de técnicos de segurança

## Escopo

Implementação da operação de alocação profissional, sem criação de novos módulos de negócio além das entidades necessárias ao fluxo:

- alocação ligada a contrato, projeto, técnico e supervisor;
- período, jornada, escala, substituição e status;
- ausências, atividades e ocorrências;
- competência mensal;
- histórico de alterações;
- autorização por permissão e isolamento por organização.

## Implementação local

- Migration: `migrations/postgres/021_professional_allocations.sql`.
- Rotas: `src/allocations.js`.
- Permissões: `allocation.read` e `allocation.manage` em `src/security.js`.
- Registro das rotas: `src/server.js`.
- Testes estruturais: `tests/allocations.test.mjs`.

O backend deriva `organization_id` do contexto autenticado, valida membros e vínculos de contrato/projeto e rejeita conflitos de período com HTTP 409. Alterações em alocações fechadas são rejeitadas; alterações de atividades, ocorrências e ausências vinculadas a competência fechada são bloqueadas por trigger.

## Validação executada

- lint: aprovado;
- typecheck: aprovado;
- build: aprovado;
- suíte automatizada: 49 aprovados, 1 pulado por credenciais E2E reais ausentes;
- pacote SQL: gerado sem secrets.

## Pendência externa

A migration 021 ainda não foi aplicada no Supabase real. A aplicação remota depende também da migration 019, cuja função `ensure_default_execution_models` já foi observada como ausente no ambiente remoto. Portanto, não estão aprovados ainda: persistência real, RLS bilateral, CRUD no navegador e isolamento entre tenants.
