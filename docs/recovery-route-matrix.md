# Matriz de rotas e funcionalidades — recuperação crítica 04/06

Data da execução: 2026-11-26  
Ambiente: homologação local `http://localhost:3000`  
Perfil observado no navegador: Administrador da organização / Operacional E2E  
Evidência: navegação real pelo menu, DOM visível, títulos das seções, estado de carregamento e console do navegador.

## Critério de leitura

- **Funcional:** botão, seção e conteúdo principal foram observados no navegador; o endpoint correspondente está implementado no código/testes.
- **Parcialmente funcional:** a tela abriu, mas o carregamento ou a persistência não pôde ser confirmado na rodada.
- **Corrigido, revalidação pendente:** defeito foi corrigido no código, mas a segunda rodada do navegador não concluiu por indisponibilidade/timeout da sessão local.
- **Fora do menu:** não há item independente; a função está agrupada em outra tela.

## Matriz

| Item | Seção/URL observada | Título observado | Endpoint/integração | Resultado | Evidência/pendência |
|---|---|---|---|---|---|
| Dashboard | `/dashboard` · `account` | Olá, Operacional E2E / Central de trabalho | `/api/auth/session`, `/api/permissions` e consultas por perfil | Funcional | Uma única seção visível; sem conteúdo de Catálogo/LPU; console sem erros na rodada autenticada. |
| Leads | `/dashboard` · `leads` | Leads | CRM de leads | Funcional | Seção abriu pelo menu e ficou isolada. |
| Clientes | `/dashboard` · `customers` | Clientes | `/api/crm/customers` | Parcialmente funcional | Tela abriu, mas ainda exibiu “Carregando clientes…” na janela de observação; requer reexecução com Supabase disponível. |
| Contratos | `/dashboard` · `contracts` | Contratos | `/api/contracts` e clientes/serviços relacionados | Parcialmente funcional | Tela e formulário abriram; carregamento de clientes permaneceu pendente na janela de observação. |
| Catálogo e LPU | `/catalogo-lpu` e `catalogWorkspace` | Catálogo e serviços | `/api/catalog/services` | Funcional | Seção isolada; formulário “Novo serviço” não aparece no Dashboard. |
| Serviços contratados | `/dashboard` · `serviceOperations` | Serviços operacionais | `/api/service-operations` e modelos de execução | Funcional | Seção abriu com formulário e estado vazio real de jornadas. |
| Projetos e tarefas | `/dashboard` · `projects` | Projetos e tarefas | `/api/projects` | Funcional | Seção abriu com título próprio e área operacional. |
| Agenda | `/dashboard` · `agenda` | Agenda | `/api/agenda/events` | Funcional | Seção abriu como Agenda independente. |
| Documentos/GED | `/dashboard` · `documents` | Documentos e GED | `/api/documents` | Funcional | Seção abriu como GED independente. |
| Treinamentos | `/dashboard` · `trainings` | Jornadas de treinamento | endpoints de treinamento persistente | Funcional | Seção abriu; alias duplicado `training` foi normalizado para `trainings`. |
| Alocações | `/dashboard` · `allocations` | Nova alocação | endpoints de alocação/apontamentos | Funcional | Seção abriu pelo menu. |
| Normas | `/dashboard` · `standards` | Modelos de normas | `/api/standards` | Funcional | Tela administrativa de modelos abriu. |
| Implantações ISO | `/dashboard` · `implementations` | Kit de acompanhamento | `/api/implementations` | Funcional | Tela de execução abriu separada de Normas. |
| Medições | `/dashboard` · `measurements` | Medições e competências | `/api/measurements` | Funcional | Tela abriu com título próprio. |
| Boletins | `/dashboard` · `measurements` | Medições e boletins | BM integrado ao fluxo de medições | Fora do menu | Não existe item independente; está agrupado em Medições e boletins. |
| Usuários | `/dashboard` · `members` | Usuários e acesso | `/api/admin/members` | Parcialmente funcional | Tela abriu; carregamento da listagem permaneceu pendente na janela observada. |
| Perfis e permissões | `/dashboard` · `roles` | Perfis e permissões | `/api/permissions` | Corrigido, revalidação pendente | Era ocultado por CSS; a correção remove a ocultação para perfis autorizados. |
| Identidade visual | `/dashboard` · `branding` | Identidade visual | rotas de branding da organização | Corrigido, revalidação pendente | Era ocultado por CSS; a correção mantém o acesso condicionado à permissão. |
| Segurança | `/dashboard` · `security` | Segurança | sessões/auditoria administrativa | Corrigido, revalidação pendente | Era ocultado por CSS; a correção mantém o acesso condicionado à permissão. |
| Auditoria | `/dashboard` · `auditAdmin` | Auditoria | `/api/audit` | Corrigido, revalidação pendente | Seção existente, mas estava ocultada; inclusão canônica condicionada à permissão administrativa. |

## Correções aplicadas

1. Removida a ocultação global de `roles`, `branding`, `security` e `auditAdmin` para usuários autorizados.
2. Mantida a filtragem por permissão no App Shell; usuários sem a permissão não recebem esses itens.
3. Consolidada a lista canônica de grupos e aliases: `training` passa a ser normalizado para `trainings`, evitando duplicidade.
4. Mantida a separação de `account` e `catalogWorkspace`; o Dashboard não monta formulários ou tabelas de manutenção do catálogo.

## Qualidade executada

- `npm run lint`: aprovado.
- `npm run typecheck`: aprovado.
- `npm run build`: aprovado.
- Testes direcionados de inicialização, UX, Design System e auditoria de endpoints: aprovados.
- Console do navegador: sem erros na rodada autenticada anterior.

## Bloqueio de homologação completa

A segunda rodada de navegação não pôde confirmar todos os endpoints e persistência porque a sessão do servidor local perdeu disponibilidade durante a execução e o navegador apresentou timeout de controle. As telas de Clientes, Contratos e Usuários permaneceram em estado de carregamento na janela observada. É necessária uma nova rodada com o processo local estável e o Supabase acessível para classificar esses três fluxos como funcionais e validar criação/edição/reload.
