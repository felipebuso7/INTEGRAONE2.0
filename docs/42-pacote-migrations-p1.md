# Pacote local para aplicação posterior — P1

Este pacote foi revisado localmente e não foi executado remotamente.

## Ordem obrigatória

1. `migrations/postgres/007_service_catalog.sql`
2. `migrations/postgres/008_tenant_active_org_guards.sql`
3. `migrations/postgres/015_crm_commercial_customer_policy.sql`

## Dependências

- `007` depende de `001_foundation.sql` e das funções `is_org_member`, `has_org_role` e `active_org_id`.
- `008` depende das tabelas e policies criadas em `002_crm.sql`, `003_customer_conversion.sql` e `004_customer_contacts.sql`.
- `015` depende das policies de clientes e contatos existentes após `003`, `004` e `008`.

## Segurança revisada

- Nenhum arquivo contém `DROP TABLE`, `TRUNCATE`, `DELETE FROM` ou `DROP SCHEMA`.
- O `organization_id` é comparado com `active_org_id()` nas policies de escrita e leitura.
- A migration `015` alinha o perfil comercial às permissões de clientes/contatos sem remover o isolamento.
- Não há credenciais ou valores de ambiente neste pacote.

## Aplicação posterior

Executar cada arquivo separadamente no SQL Editor do projeto `IntegraOne`, nesta ordem. Após cada execução, confirmar o resultado antes de continuar. Depois consultar tabelas, constraints, índices e `pg_policies`; por fim executar o teste bilateral com dois usuários autenticados.

## Estado atual

Não aplicado remotamente. O SQL Editor está indisponível neste ambiente e as tabelas LPU/projetos continuam retornando 404 pelo REST.
