# Serviços e LPU

## Implementação confirmada no código

- Categorias em `service_categories`.
- Serviços em `services` com código, nome, descrição, unidade, periodicidade, prazo padrão, preços, status e vigência.
- Histórico versionado em `service_price_history`.
- Código único por organização.
- Funções atômicas `create_service_with_history` e `update_service_with_history`.
- Autorização no backend e RLS vinculada à organização ativa.
- Listagem, busca, filtro, detalhe, criação, edição e arquivamento na interface.

## Testes locais

- `npm test`: 43 aprovados; 1 teste de login real omitido por credenciais E2E ausentes.
- `npm run lint`: aprovado.
- `npm run typecheck`: aprovado.
- `npm run build`: aprovado.

## Validação remota

Consultas reais ao Supabase retornaram HTTP 404 para `service_categories`, `services` e `service_price_history`. Assim, a persistência, o RLS e o recarregamento no banco oficial não podem ser declarados validados.

## Ação necessária

Aplicar as migrations `007_service_catalog.sql` e suas dependências anteriores no projeto Supabase correto. Após a aplicação, retestar criação, edição de preço, histórico, arquivamento, duplicidade e isolamento bilateral.
