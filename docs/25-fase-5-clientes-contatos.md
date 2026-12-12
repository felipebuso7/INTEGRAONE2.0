# Fase 5 — Clientes e contatos

## Objetivo

Implementar o cadastro persistente de clientes e contatos no Supabase, mantendo a relação com leads convertidos, o tenant derivado da sessão e as permissões no backend.

## Arquivos alterados

- `src/server.js`: rotas e interface de clientes/contatos.
- `src/security.js`: permissões de clientes e contatos para administrador/gestor.
- `migrations/postgres/004_customer_contacts.sql`: tabela, índices, chave composta e RLS de contatos.
- `tests/crm-contract.test.mjs`: contratos de migration, backend e interface.
- `docs/25-fase-5-clientes-contatos.md`: evidências desta fase.

## Migration

`004_customer_contacts.sql` foi aplicada no projeto Supabase real com sucesso observado no SQL Editor. A migration é não destrutiva e cria `customer_contacts`, índices, unicidade de contato principal, foreign keys e políticas RLS. A tabela usa `organization_id` e uma foreign key composta para impedir que um contato seja associado a cliente de outro tenant.

## Decisões

- Cliente novo deriva `organization_id` da organização ativa da sessão; o payload não escolhe tenant.
- O responsável é validado como membro da organização ativa.
- Clientes arquivados deixam a listagem padrão; o filtro `archived` permite consulta explícita.
- Contatos arquivados não aparecem no detalhe padrão.
- Apenas administrador e gestor criam/editam/arquivam clientes e contatos; visualização segue a permissão de leitura de clientes.
- O histórico de lead convertido permanece em `source_lead_id` e nos dados existentes do lead.

## Testes executados

- Testes estruturais de migration, rotas e UI: previstos em `npm test`.
- E2E real no navegador: cliente criado e editado no Supabase; contato criado e listado no detalhe; persistência confirmada por consulta da API após recarregamento.
- Isolamento: o backend aplica organização derivada da sessão e a RLS permanece habilitada; a validação cruzada deve ser repetida com a sessão do Tenant B no navegador.

## Critérios históricos — requerem revalidação

- CRUD de cliente implementado com persistência real.
- Busca e filtro por status implementados.
- Contatos criados, editados e arquivados com persistência real.
- Tenant e responsável validados no backend.
- Acesso por ID passa por escopo de organização.
- Estados de carregamento, vazio, sucesso e erro presentes na interface.
- Sessão do Tenant B não listou clientes do Tenant A e o acesso direto ao cliente do Tenant A retornou `Cliente não encontrado.`.

## Critérios reprovados ou pendentes

- A última confirmação visual da edição de contato não foi concluída porque o controle de navegador perdeu a conexão durante o diálogo de confirmação do arquivamento; o endpoint PATCH e o teste contratual permanecem implementados.

## Bloqueios

Bloqueio de validação: a automação do navegador perdeu a conexão antes da evidência final da edição de contato. Não foi declarado sucesso completo.

## Próxima fase

Somente após esta validação: contratos. Não implementar nesta fase.
