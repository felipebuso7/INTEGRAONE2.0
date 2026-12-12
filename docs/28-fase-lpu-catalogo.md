# Sprint LPU — catálogo de serviços

## Status

PARCIAL — código e testes locais aprovados; aplicação da migration no Supabase real pendente de confirmação operacional.

## Escopo implementado

- categorias por organização;
- catálogo de serviços;
- unidade de cobrança;
- periodicidade e prazo padrão;
- preço de referência e preço mínimo;
- vigência;
- status ativo/inativo/arquivado;
- histórico persistente versionado de alterações de preço;
- autorização no backend;
- preço abaixo do mínimo restrito à permissão `catalog.services.price_override`;
- filtro obrigatório por organização ativa;
- interface mínima com criação, busca, edição, arquivamento e histórico.

## Arquivos

- `migrations/postgres/007_service_catalog.sql`
- `src/security.js`
- `src/server.js`
- `tests/crm-contract.test.mjs`

## Segurança

O `organization_id` é derivado da sessão e não é aceito do payload. A leitura exige associação ativa; escrita exige perfil administrador ou gestor. Preços abaixo do mínimo são permitidos somente para administrador/gestor. As tabelas possuem RLS, foreign keys, índices e constraints não destrutivas.

## Testes

- typecheck: aprovado;
- lint: aprovado;
- build: aprovado;
- testes estruturais: 22 aprovados;
- consulta real ao Supabase: não executada para o catálogo nesta execução;
- migration real `007_service_catalog.sql`: não aplicada nesta execução.

## Bloqueio

Aplicar a migration no projeto Supabase `IntegraOne` requer execução explícita no SQL Editor. Até essa aplicação, a interface LPU não deve ser considerada disponível em produção.

## Próxima ação

Aplicar e verificar `007_service_catalog.sql`; depois executar E2E real de criação, edição, histórico, arquivamento e isolamento do catálogo. Somente então iniciar contratos.
