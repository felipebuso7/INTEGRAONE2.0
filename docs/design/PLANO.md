# Plano de execução verificável

## Fase 0 — baseline visual e contrato (1 ciclo)

- Consolidar tokens e inventário de rotas.
- Aceite: nenhuma tela usa token concorrente para cor primária, há uma fonte de navegação e screenshots baseline preservadas.

## Fase 1 — shell e login (2 ciclos)

- Refazer Topbar, Sidebar, drawer mobile, breadcrumbs e login.
- Aceite mensurável: 1440/1024/390 sem overflow; menu sem duplicatas; foco visível; login, erro, recuperação e logout persistem no fluxo real.

## Fase 2 — componentes de data entry (2 ciclos)

- Implementar Field, Button, Input, Select, DatePicker, MoneyInput, PhoneInput, estados e confirmação.
- Aceite: cada componente tem teste de teclado, foco, erro, disabled e loading; nenhuma tela usa placeholder como único label.

## Fase 3 — Leads e Clientes (2 ciclos)

- Separar lista, criação/edição e detalhe; aplicar busca, filtros, paginação e histórico.
- Aceite: usuário encontra registro em até 2 ações, cria/edita/arquiva com backend real, recarrega e mantém persistência.

## Fase 4 — Contratos e Catálogo (2 ciclos)

- Formulário por seções; LPU e preço contratado; detalhe com serviços.
- Aceite: preço e quantidade persistidos, histórico preservado, sem alteração silenciosa de preço usado.

## Fase 5 — Operação (3 ciclos)

- Projetos, tarefas, agenda e progresso persistido.
- Aceite: contrato → projeto → tarefa → agenda; progresso recalcula após salvar/reload; mobile sem tabela ilegível.

## Fase 6 — Dashboard por perfil (2 ciclos)

- Dashboard único por permissão, estados reais, próxima ação e links de origem.
- Aceite: cada indicador retorna à origem; cliente não vê Administração/CRM; nenhum perfil cruza tenant; sem números hardcoded.

## Fase 7 — acessibilidade e regressão (1 ciclo)

- WCAG 2.2 AA, teclado, leitor, contraste, screenshots comparativas.
- Aceite: contraste medido, foco em todos controles, tab order previsível, 6 viewports sem clipping.

## Fase 8 — homologação visual (1 ciclo)

- Reexecutar screenshots e fluxos reais; registrar diferenças e pendências.
- Aceite: zero crítico/alto aberto nas telas do MVP; testes funcionais e E2E executados sem ignorados corrigíveis.

## Riscos e trade-offs

- O runtime atual concentra HTML/CSS/JS em strings de server.js/ui.js; consolidar componentes reduz regressão, mas exige migração incremental.
- Há várias extensões de navegação e Dashboard; remover duplicidade sem mapear todas as rotas pode quebrar permissões.
- A validação visual depende de identidades remotas reais; não criar tenants ou usuários fictícios para preencher estados.
- Filtros e paginação devem respeitar o contrato atual dos endpoints; não mover regra de autorização para o cliente.

