# Modelos de serviço não ISO

## Escopo

Esta entrega cobre somente `TREINAMENTO`, `ALOCACAO_PROFISSIONAL`, `OPERACAO_RECORRENTE` e `SERVICO_AVULSO`.

## Confirmado localmente

- `TREINAMENTO`: migrations 019/020, rotas e testes estruturais existentes para turma, participantes, presença, evidências e certificados.
- `ALOCACAO_PROFISSIONAL`: migration 021, rotas e testes estruturais existentes para período, conflito, ausência, atividade, ocorrência, competência e histórico.
- `OPERACAO_RECORRENTE` e `SERVICO_AVULSO`: migration 028, rotas `/api/service-operations`, UI básica persistente, validação da cadeia cliente–contrato–serviço–projeto, rotinas, indicadores, execuções e histórico.
- organização é derivada da sessão; o payload não aceita `tenant_id`/`organization_id` como fonte de autoridade.
- lint, typecheck, build e testes automatizados locais passaram após a implementação.

## Migration 028

Arquivo: `migrations/postgres/028_non_iso_service_operations.sql`.

Cria, sem apagar dados:

- `service_operations`;
- `recurring_operation_routines`;
- `recurring_operation_indicators`;
- `recurring_operation_runs`;
- `service_operation_history`.

Inclui FKs compostas por organização, índices, constraints, trigger de histórico e RLS baseado em `active_org_id()`, `is_org_member()` e `has_org_role()`.

## Migration 029

Arquivo: `migrations/postgres/029_non_iso_operational_services.sql`.

Esta extensão adiciona tarefas, documentos operacionais, registros de ASO e plataformas de terceiros. Ela também contém remoção/recriação de constraints de enumeração; por isso não deve ser aplicada sob uma política que proíba qualquer `DROP` sem revisão manual e migration corretiva versionada.

## Não confirmado

- As migrations 028 e 029 ainda não foram aplicadas/confirmadas no Supabase remoto nesta rodada. O `db:status` REST confirmou 022–025, mas as tabelas 028/029 retornaram HTTP 404.
- Portanto, não foi declarado CRUD remoto, persistência remota ou isolamento bilateral aprovado para esses dois modelos.
- E2E real dos quatro modelos não foi aprovado nesta rodada; não há cadeia remota preparada para criar dados sem inventar registros.

## Próxima ação reproduzível

Aplicar `migrations/postgres/028_non_iso_service_operations.sql` no projeto Supabase `IntegraOne` por um canal autorizado. Revisar e, se necessário, substituir a parte destrutiva de `migrations/postgres/029_non_iso_operational_services.sql` por migration corretiva antes de aplicar. Depois executar `npm run db:status`, `npm test` e um E2E com cadeia real de cliente, contrato, item de contrato, serviço e projeto.
