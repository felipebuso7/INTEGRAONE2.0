# Contratos básicos

## Escopo

Implementação local do fluxo de contratos básicos, sem parcelas, reajustes, faturamento ou medições.

## Entregue

- `contracts`, `contract_items` e `contract_change_history` em `migrations/postgres/017_basic_contracts.sql`.
- Cliente, número, vigência, status, observações e total.
- Itens vinculados exclusivamente a serviços ativos da LPU do mesmo tenant.
- Quantidade, preço de referência, preço mínimo, desconto, preço final e total de linha.
- Criação e atualização atômicas via RPCs com `SECURITY DEFINER` e `search_path` seguro.
- Histórico versionado de criação, atualização e arquivamento.
- RLS por organização ativa e autorização de administração no backend.
- Rotas de listar, buscar, visualizar, criar, editar e arquivar em `src/contracts.js`.
- Interface inicial em `src/contracts-ui.js`.

## Segurança e integridade

- `organization_id` é derivado de `active_org_id()`; não é aceito do cliente.
- Clientes e serviços são validados por organização.
- Serviço arquivado não pode ser incluído.
- Número é único por organização.
- Cliente, contrato e item possuem chaves estrangeiras compostas por organização.
- Preço abaixo do mínimo exige permissão de administrador.
- Contratos arquivados não podem ser editados.

## Validação executada

- `npm test`: 43 aprovados, 1 teste de login real omitido por credenciais E2E não configuradas.
- `npm run lint`: aprovado.
- `npm run typecheck`: aprovado.
- `npm run build`: aprovado.
- Verificação estrutural da migration e das rotas: aprovada.

## Bloqueio de validação remota

No momento da implementação, consultas reais ao Supabase retornaram HTTP 404 para `services`, `contracts` e `contract_items`. Isso indica que as migrations da LPU e `017_basic_contracts.sql` ainda não estão aplicadas ou expostas no projeto remoto. Portanto, não é possível declarar persistência, cálculo, RLS ou E2E de contratos aprovados no Supabase.

## Próxima ação

Aplicar, em ordem e no projeto Supabase correto, as migrations `007_service_catalog.sql` e `017_basic_contracts.sql`; depois executar o fluxo real com dois usuários/tenants e confirmar criação, edição, recálculo, arquivamento e isolamento.
