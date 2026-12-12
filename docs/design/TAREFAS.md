# Tarefas frequentes e custo de navegação

Atualizado em 19/11/2026. A medição foi executada no navegador com Playwright em uma sessão autenticada real (`Operacional E2E — IntegraOne E2E A`). Os tempos são observações daquela execução, não uma promessa de latência de produção.

## Critério

Antes = cliques visíveis pela sidebar e pelo fluxo existente. Depois = atalho Ctrl/Cmd+K + seleção do resultado; portanto, uma ação de seleção. Quando a paleta não encontrou uma ação funcional correspondente, o item foi marcado como indisponível, sem inventar rota ou endpoint.

## Comercial

| Tarefa | Antes | Depois | Situação |
|---|---:|---:|---|
| Abrir Leads | 1 clique | 1 seleção | disponível |
| Criar lead | 2 cliques | 1 seleção | disponível |
| Abrir Clientes | 1 clique | 1 seleção | disponível |
| Abrir Agenda | 1 clique | 1 seleção | disponível |
| Abrir Contratos | 1 clique | 1 seleção | disponível |
| Registrar atividade | 2 cliques | — | ação não encontrada na sessão |
| Criar follow-up | 2 cliques | 1 seleção | disponível |
| Buscar cliente | 2 cliques | — | registro/ação depende de consulta contextual |
| Editar lead | 2 cliques | — | exige abrir um registro real |
| Converter lead | 2 cliques | 1 seleção | disponível |

## Operação

| Tarefa | Antes | Depois | Situação |
|---|---:|---:|---|
| Abrir Agenda | 1 clique | 1 seleção | disponível |
| Abrir Projetos e tarefas | 1 clique | 1 seleção | disponível |
| Criar evento | 2 cliques | 1 seleção | disponível |
| Ver tarefas atrasadas | 2 cliques | — | sem ação global equivalente |
| Abrir Documentos e GED | 1 clique | 1 seleção | disponível |
| Criar tarefa | 2 cliques | — | sem ação global equivalente |
| Reagendar atividade | 2 cliques | 1 seleção | disponível quando há registro |
| Anexar documento | 2 cliques | — | depende do detalhe do registro |
| Ver projeto | 2 cliques | — | depende de registro real |
| Concluir tarefa | 2 cliques | — | depende de registro e permissão |

## Administração

| Tarefa | Antes | Depois | Situação |
|---|---:|---:|---|
| Abrir Dashboard | 1 clique | 1 seleção | disponível |
| Abrir Organização | 1 clique | 1 seleção | disponível |
| Abrir Usuários | 1 clique | 1 seleção | disponível |
| Abrir Perfis e permissões | 1 clique | — | oculto/indisponível nesta sessão |
| Abrir Segurança | 1 clique | — | oculto/indisponível nesta sessão |
| Abrir Identidade visual | 1 clique | — | oculto/indisponível nesta sessão |
| Abrir Auditoria | 1 clique | 1 seleção | disponível |
| Criar cliente | 2 cliques | 1 seleção | disponível |
| Criar contrato | 2 cliques | 1 seleção | disponível |
| Criar medição | 2 cliques | 1 seleção | disponível |

## Gestão ISO

| Tarefa | Antes | Depois | Situação |
|---|---:|---:|---|
| Abrir Normas | 1 clique | 1 seleção | disponível |
| Abrir Implantações ISO | 1 clique | 1 seleção | disponível |
| Abrir Projetos e tarefas | 1 clique | 1 seleção | disponível |
| Abrir Documentos e GED | 1 clique | 1 seleção | disponível |
| Abrir Agenda | 1 clique | 1 seleção | disponível |
| Criar tarefa | 2 cliques | — | sem ação global equivalente |
| Abrir evidências | 2 cliques | — | depende de módulo/registro real |
| Continuar implantação | 2 cliques | 1 seleção | disponível |
| Ver pendências | 2 cliques | 1 seleção | disponível |
| Abrir Kit de acompanhamento | 2 cliques | 1 seleção | disponível |

## Limite da evidência

Não existem, no ambiente local disponível, sessões independentes completas para os quatro papéis. Por isso a tabela mede a sessão disponível e registra indisponibilidade quando a permissão, o registro ou a ação não puderam ser comprovados. Não foi usado dado fictício para preencher lacunas.
