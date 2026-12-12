# Integral One — Plano faseado

## Fase 0 — Diagnóstico

Entregas: inventário, mapa de módulos/entidades, riscos, decisões, backlog e próxima tarefa. Critério: nenhum fato sem evidência e nenhum módulo declarado funcional sem execução comprovada.

## Fase 1 — Fundação

Criar execução local, configuração segura, banco, migrations não destrutivas, autenticação, sessão, organizações, tenancy, usuários, papéis, permissões, RLS, auditoria, erros e testes básicos. Saída: login e isolamento comprovados por testes automatizados e navegador.

## Fase 2 — CRM

Leads, atividades, follow-ups e carteira comercial primeiro; propostas e conversão permanecem posteriores. O código PostgreSQL/RLS deve ser preparado antes da UI. Saída somente após persistência real, isolamento e E2E.

## Fase 3 — Clientes, serviços e contratos

Clientes, contatos, catálogo/LPU, serviços contratados, contratos, vigência, preços congelados, descontos e documentos contratuais.

## Fase 4 — Projetos e operação

Projetos, obras, equipes, responsáveis, tarefas, agenda, progresso baseado em dados e documentos operacionais.

## Fase 5 — Normas e portal

Normas, fases, cláusulas, requisitos, itens, templates, implantação, evidências, GED e acesso externo limitado.

## Fase 6 — Financeiro

Competências, medições, aprovação, ajustes, encerramento, faturamento e histórico.

## Fase 7 — Homologação e go-live

E2E, RLS, regressão, acessibilidade, responsividade, performance, backup/restauração, rollback, smoke test e decisão formal de go-live.

## Critério de avanço

Cada fase só avança com seus critérios de aceite, evidências, testes e ausência de bloqueios P0/P1. Telas sem persistência, mocks de produção e sucesso sem confirmação do backend são proibidos.
