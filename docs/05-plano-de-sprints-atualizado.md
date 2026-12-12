# Plano de sprints atualizado

## Sprint 0 — Rebaseline e congelamento

- **Objetivo:** estabelecer fonte atual e separar núcleo de extensões.
- **Escopo:** documentos 00–07, inventário local/remoto, blockers, congelamento de redesign.
- **Fora:** novos módulos e correções cosméticas amplas.
- **Dependências:** acesso ao projeto e evidência atual.
- **Testes/aceite:** documentos criados; `lint`, `typecheck`, `build`, testes locais e `db:status` registrados.
- **Pronto:** divergências e primeira tarefa P1 identificadas.

## Sprint 1 — Infraestrutura, tenants, perfis e RLS

- **Objetivo:** tornar o ambiente remoto seguro e executável.
- **Escopo:** migrations 032/033/034, Storage privado, auditoria, catálogo de perfis, identidades independentes, escopo por tenant/cliente/projeto.
- **Fora:** redesign e módulos novos.
- **Backend/banco:** aplicar SQL seguro; confirmar tabelas, funções, constraints, índices, RLS e policies.
- **Testes:** sessões A/B e todos os perfis; URL alterada, CRUD, Storage e usuário desativado.
- **Aceite:** zero 503 causado por schema; isolamento bilateral aprovado; perfis não compartilhados.
- **Risco:** depende de SQL Editor/CLI/Postgres e criação de identidades.

## Sprint 2 — CRM e clientes

- **Objetivo:** fechar Lead→atividade→follow-up→cliente→contato.
- **Fora:** automações externas.
- **Backend/UI:** CRUD, busca, filtros, conversão sem duplicidade e histórico.
- **Testes:** reload, novo login, carteira, tenant e permissões.
- **Pronto:** vertical CRM aprovado em duas sessões reais.

## Sprint 3 — LPU, serviços e contratos

- **Objetivo:** fechar serviço real→preço→contrato.
- **Backend/UI:** histórico de preço, quantidade, desconto autorizado, valor contratado e vínculo.
- **Testes:** múltiplos itens, arquivamento, preço preservado e isolamento.
- **Pronto:** contrato aparece no cliente/projeto e sobrevive a reload.

## Sprint 4 — Projetos, equipes, tarefas e agenda

- **Objetivo:** operação executável e progresso derivado de tarefas.
- **Backend/UI:** membros, dependências, histórico, status, prazos, agenda e filtros.
- **Testes:** criação/edição/conclusão/reagendamento e escopo por projeto.
- **Pronto:** fluxo completo sem 503, com histórico e cálculo persistido.

## Sprint 5 — Kit, GED e Portal mínimo

- **Objetivo:** ligar etapas, tarefas, documentos, evidências e visão do cliente.
- **Backend/UI:** versões, autoria, links assinados, Portal somente leitura/ações autorizadas.
- **Testes:** Storage A/B, expiração, cliente sem CRM/Admin, download seguro.
- **Pronto:** documentos persistem e o Portal não cruza tenants.

## Sprint 6 — Medições e boletins

- **Objetivo:** operar competências e revisão.
- **Fora:** e-mail/PDF se provedor/decisão de release não estiverem disponíveis.
- **Backend/UI:** lançamento, revisão, aprovação/contestação, encerramento e histórico.
- **Testes:** valores do contrato, competência encerrada sem alteração direta, permissões.
- **Pronto:** medição persistente; PDF/e-mail só com prova real.

## Sprint 7 — PDF, e-mail e integrações de comunicação (extensão)

- **Objetivo:** gerar documento real e confirmar entrega.
- **Dependências:** provedor configurado, credencial segura, política de anexos.
- **Aceite:** PDF derivado do banco, histórico de envio, falha visível e reenvio autorizado.

## Sprint 8 — UI/UX e consistência

- **Objetivo:** corrigir apenas problemas que impedem uso do núcleo validado.
- **Aceite:** estados loading/vazio/erro, responsividade desktop/tablet/mobile, foco, contraste e nenhum botão sem ação.

## Sprint 9 — Regressão e homologação

- **Objetivo:** validar tudo com perfis independentes e dois tenants.
- **Testes:** lint, typecheck, build, unit/integration/API/E2E, console/rede, migrations, RLS, Storage e persistência.
- **Go/no-go:** qualquer P0/P1, migration remota pendente, mock/fallback crítico, teste corrigível ignorado, 503 ou acesso cruzado = não pronto.

