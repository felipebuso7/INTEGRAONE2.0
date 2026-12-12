# UAT — Defeitos e bloqueios

Data: 2026-11-30

| ID | Severidade | Reprodução | Resultado obtido | Causa | Correção/ação |
|---|---|---|---|---|---|
| DEF-001 | P1 | Executar `npm run test:e2e -- tests/e2e/agenda-real.spec.mjs --trace=off` e criar evento recorrente | HTTP 400: `calendar_events.periodicity` ausente no schema cache remoto | Migration local 077/071 não está aplicada no projeto remoto acessível | Aplicar a migration no Supabase correto e repetir a E2E; não remover o campo do payload |
| DEF-002 | P2 | Executar `documents-real.spec.mjs` | Contrato não encontrado na fixture do Tenant A | Dados de homologação insuficientes/inconsistentes para a cadeia documental | Preparar fixture isolada com cliente, contrato e projeto persistidos; repetir o fluxo |
| DEF-003 | P1 de teste, não confirmado como defeito do produto | Executar `measurements-real.spec.mjs` | Tenant B recebe 403 ao tentar ativar Tenant A, enquanto o teste esperava 200 | A expectativa do teste contradiz a regra de isolamento bilateral | Corrigir o cenário para esperar 403 e validar leitura/edição cruzada negadas |
| DEF-004 | Corrigido | Executar `commercial-navigation.spec.mjs` | Teste esperava cabeçalho autenticado ausente | Asserção antiga ficou incompatível com o AppShell atual | Asserção atualizada para exigir exatamente um cabeçalho autenticado |

Não há evidência de P0 local nesta execução. O DEF-001 impede aprovar o fluxo de Agenda e mantém o UAT aberto.
