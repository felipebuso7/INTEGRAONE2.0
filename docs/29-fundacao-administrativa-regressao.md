# Regressão da fundação administrativa

## Resultado

BLOQUEADA — o teste real reproduziu vazamento de leitura entre tenants no endpoint REST do Supabase.

## Evidência

- usuário A ativo no Tenant A `ff75626f-3b6b-42ff-8420-9aa006320639`;
- usuário B de teste ativo no Tenant B `4bb5ffcd-9783-44f6-ad41-6f86045b233e`;
- leitura de um lead do Tenant A com o token do usuário B retornou HTTP 200 e um registro;
- login, tenants distintos e logout continuam funcionando.

## Causa provável confirmada no código local

As policies CRM originais verificavam associação ao tenant do registro, mas não exigiam que o tenant fosse o `active_org_id()` da sessão. Isso permite que uma associação adicional ou estado inconsistente torne o registro legível.

## Correção local

Foi criada `migrations/postgres/008_tenant_active_org_guards.sql`, que restringe leitura, atualização e exclusão de leads, atividades, transferências, clientes e contatos ao tenant ativo, sem DROP ou remoção de dados.

## Não confirmado

A migration 008 não foi aplicada no Supabase real porque o canal autenticado do navegador rejeitou a observação/ação na origem `supabase.com`. Portanto RLS não pode ser considerado corrigido.

## Próxima ação obrigatória

Aplicar 008 no projeto `IntegraOne` e repetir os testes com dois usuários. Não iniciar LPU, contratos ou outros módulos até a leitura cruzada retornar zero linhas e alterações/exclusões cruzadas não afetarem o registro.

## Auditoria posterior

Foi criada a migration não destrutiva `009_security_audit_guards.sql` para restringir políticas administrativas de organizações, membros, perfis e auditoria ao tenant ativo. A migration ainda não foi aplicada no Supabase remoto nesta execução.
