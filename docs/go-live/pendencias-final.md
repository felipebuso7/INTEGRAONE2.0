# Pendências finais para homologação

**Data:** 2026-11-26  
**Decisão:** não pronto para homologação formal.

## P0 — bloqueia execução ou segurança

- Schema remoto não confirmado: `DATABASE_URL` ausente.
- Migration 065 não confirmada/aplicada; E2E ISO falha com HTTP 400 no campo `depends_on_item_id`.
- RLS, policies, constraints e Storage privados não podem ser homologados apenas pelo REST anônimo.

## P1 — bloqueia a homologação

- Cenário E2E de desativação de membro ainda falha no navegador.
- Fluxos de Portal, GED, treinamento, alocação, medição e BM não têm execução formal autenticada aprovada nesta rodada.
- Matriz completa dos sete perfis ainda não foi aprovada.

## Correções executadas nesta rodada

- Atualizado o checklist, cenários e critérios de aprovação.
- Corrigidos testes E2E administrativos para refletir o Dashboard atual, esperar o estado de bootstrap pronto e enviar justificativa de arquivamento.
- Corrigida a UI de arquivamento de leads para enviar motivo e justificativa exigidos pelo backend.
- Backend agora não declara sucesso quando atualização de membro não retorna registro persistido.
- Lint, typecheck, build e 118 testes locais continuam aprovados.

## Ações externas únicas

1. Configurar conexão administrativa `DATABASE_URL` do projeto Supabase correto e aplicar/confirmar migrations pendentes sem DROP.
2. Reexecutar a suíte E2E formal, incluindo Storage e os sete perfis.

