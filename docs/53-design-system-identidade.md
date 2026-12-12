# Design system e identidade por tenant

## Base visual

O layout principal agora usa tokens CSS para cor primária, cor secundária, superfície, borda, foco e texto secundário. Os tokens são aplicados ao cabeçalho, navegação, botões, campos, cartões, tabelas, estados de carregamento, mensagens e responsividade.

As regras mantidas são: uma ação principal por formulário, foco visível, estados de carregamento e vazio, mensagens de erro próximas ao contexto e confirmação para arquivamento. Nenhum sucesso é exibido antes da resposta persistida da API.

## Identidade da organização

- Migration local: `027_organization_branding.sql`.
- Endpoint administrativo: `GET /api/organizations/branding` e `PATCH /api/organizations/:id/branding`.
- Endpoint do portal: `GET /api/portal/branding`.
- Logo aceita: PNG, JPEG ou WebP, até 2 MB, com assinatura de bytes validada no backend.
- O navegador reduz a imagem para no máximo 512 px antes do envio; o backend mantém o limite e valida o conteúdo.
- O arquivo é gravado no bucket privado `integralone-documents`, em caminho segregado pela organização.
- Alterações geram `organization_branding_history` com usuário, versão e data.
- URLs de logo são assinadas por 300 segundos; nenhum link público é criado.

## Estado de validação

Confirmado localmente: lint, typecheck, build, rotas HTTP das páginas, testes automatizados e E2E real do portal. A rota específica de branding foi priorizada sobre a rota parametrizada de organização, evitando interpretar `branding` como UUID. A consulta REST sem expor valores retornou HTTP 400 para as colunas de branding, indicando que a migration 027 ainda não está aplicada no Supabase `IntegraOne`. A aplicação remota da migration 027 e a validação visual do upload precisam ser executadas no Supabase; não foram simuladas.
