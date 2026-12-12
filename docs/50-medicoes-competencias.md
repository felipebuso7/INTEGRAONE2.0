# Medições e competências

## Escopo

Este módulo cobre a competência mensal, lançamentos de atividades executadas, ajustes, revisão, contestação, aprovação do cliente, encerramento e histórico. Faturamento fiscal está fora do escopo.

## Persistência

A migration local é `migrations/postgres/025_measurements.sql`. Ela cria `measurement_competencies`, `measurement_entries`, `measurement_adjustments` e `measurement_history`, com vínculos compostos por organização, chave idempotente por organização, índices, constraints e RLS.

O backend deriva a organização da sessão, valida a cadeia cliente → contrato → projeto → serviço e obtém o preço da linha ativa de `contract_items`. A migration não usa uma FK direta para garantir que o serviço esteja no contrato porque a tabela existente não possui uma chave única composta compatível; essa regra é validada no backend. Lançamentos possuem chave idempotente por organização, podem ser editados ou excluídos antes da aprovação/encerramento e recalculam os totais por trigger no banco.

## Estados e fluxo

`draft → in_review → client_approved → closed`.

Uma revisão pode retornar a competência para `contested`; a operação pode reenviar para revisão. O cliente gestor aprova pelo endpoint do portal. Uma competência encerrada não aceita lançamentos, ajustes, exclusão ou alteração de vínculos; ajustes atualizam o total e geram histórico. A interface expõe criação, edição de observações, lançamento, exclusão controlada, ajustes, revisão, contestação e encerramento.

## Validação

- Testes locais estruturais: `npm test`.
- Verificações de qualidade: `npm run lint`, `npm run typecheck`, `npm run build`.
- A migration 025 foi reconhecida anteriormente via REST no Supabase IntegraOne; o teste E2E deve ser executado com dois usuários reais e cadeia cliente/contrato/projeto/serviço existente. Sem essa cadeia, o módulo deve permanecer bloqueado, sem dados fictícios.
- Validação local/E2E operacional executada com cadeia real: criação, lançamento, idempotência, edição, ajuste, envio, contestação, reenvio, revisão e isolamento bilateral. A aprovação/encerramento pelo portal permanece pendente quando a identidade portal autenticada inicia em outro cliente; não foi contornado com troca artificial de sessão.
