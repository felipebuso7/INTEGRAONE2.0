# Matriz QA — contratos e arquivamento comercial

Execução: 20/11/2026, ambiente local apontando para o Supabase configurado. As fixtures usam o marcador `QA integridade <timestamp>` e são arquivadas na limpeza; nenhuma fixture existente foi sobrescrita.

## Contratos

| Cenário | Resultado esperado | Resultado observado | Status |
|---|---|---|---|
| Clientes ativos no seletor | Lista real, filtrada pela organização | O seletor carregou clientes reais e o campo de pesquisa filtrou por nome | Aprovado |
| Cliente inexistente/outro escopo | Rejeitar vínculo | API rejeitou cliente fora da organização ativa com 400 | Aprovado |
| Número ausente | Validação antes da persistência | 400, sem contrato criado | Aprovado |
| Vigência invertida | Rejeitar data final anterior | 400 | Aprovado |
| Serviço inexistente | Erro de domínio, não erro interno | Corrigido para 400 no endpoint; o ambiente remoto respondeu 503 por erro da RPC antes do mapeamento em uma execução | Pendente remoto |
| Dois serviços e descontos | Total calculado no backend | Persistência e total verificados no E2E: `2 × (100 - 10) + 3 × (250 - 25) = 855` | Aprovado |
| Edição e reload | Cliente, itens, status e histórico preservados | PATCH 200, GET posterior com 2 itens e histórico >= 2 | Aprovado |
| ID alterado | Não acessar contrato de outro registro | GET do UUID inexistente retornou 404 | Aprovado |

## Arquivamento

| Cenário | Resultado esperado | Resultado observado | Status |
|---|---|---|---|
| Diálogo do produto | Sem `window.confirm`, motivo e justificativa obrigatórios | Diálogo customizado abriu e cancelamento preservou o lead | Aprovado |
| Justificativa ausente | Bloquear operação | Endpoint respondeu 400 | Aprovado |
| Arquivamento confirmado | Persistir estado e auditoria | Bloqueado pelo Supabase remoto: RPC/tabela da migration 038 ausente; endpoint respondeu 503 | Bloqueado externo |
| Filtro arquivados/histórico/restauração | Consultar e restaurar mantendo histórico | Não executável com segurança até aplicar 038 remotamente | Bloqueado externo |

## Registros de teste

- Teste E2E novo: `tests/e2e/contracts-archive-integrity.spec.mjs`.
- Contratos E2E existente: `tests/e2e/contracts-crud.spec.mjs` — passou.
- Navegação/diálogo existente: `tests/e2e/commercial-navigation.spec.mjs` — passou.
- Contratos de unidade/segurança: `tests/crm-contract.test.mjs` — incluído na regressão local.

## Correções aplicadas

- `src/contracts.js`: erros de domínio das RPCs de contrato agora são convertidos em 400/403/409, em vez de serem expostos como 503 genérico.
- `src/leads-archive-ui.js`: após confirmação bem-sucedida, mantém o feedback de sucesso visível antes de atualizar a listagem.

## Bloqueio remoto exato

`npm run db:status` confirmou `038: PENDENTE — ausentes: lead_archive_events`. `npm run db:migrate` não aplica 038: o runner informa que as migrations pendentes 032, 036 e 040 exigem PostgreSQL direto ou SQL Editor autenticado. O arquivamento auditável não deve ser aprovado até aplicar `migrations/postgres/038_lead_archive_audit.sql` no projeto Supabase correto e confirmar a tabela, as policies e as funções `archive_lead_with_reason` e `restore_lead_with_reason`.
