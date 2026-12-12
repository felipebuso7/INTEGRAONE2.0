# PMO 05 — Plano de sprints

**Data:** 2026-11-20  
**Regra:** cada sprint termina com evidência, não apenas com código compilando.

## Sprint 0 — estabilização e inventário real

**Faz:** aplicar/confirmar estado remoto, reconciliar migrations 029–058, inventariar rotas, fixtures e endpoints 503, definir dados de homologação.  
**Testes:** db status autenticado, lint, typecheck, build, API smoke e console.  
**Aceite:** nenhuma migration é declarada aplicada sem confirmação; matriz de rotas e bloqueios atualizada.  
**Não faz:** novas funcionalidades, redesign, integrações fiscais.

## Sprint 1 — segurança, perfis e permissões

**Faz:** identidades independentes, dois tenants, assignments/escopos, RLS, Storage privado, acesso direto por ID.  
**Testes:** A/B bilateral para leitura/escrita/arquivamento, Portal, documentos, Agenda e dashboard.  
**Aceite:** zero acesso cruzado; roles e permissões passam por endpoint e UI.  
**Não faz:** novos módulos ou automação.

## Sprint 2 — CRM, clientes e contratos

**Faz:** Lead → atividade → conversão → cliente → contrato → itens LPU, duplicidade e arquivamento.  
**Testes:** CRUD, reload, tenant, telefone/moeda, contrato com cliente ativo e serviços.  
**Aceite:** contrato persistido ligado ao cliente e itens corretos.  
**Não faz:** execução operacional avançada.

## Sprint 3 — serviços e modelos operacionais

**Faz:** LPU, modelos de treinamento/alocação, versionamento da jornada.  
**Testes:** contratar serviço cria instância; edição do modelo não altera execução iniciada.  
**Aceite:** modelo, contratado e execução separados.  
**Não faz:** dashboard executivo novo.

## Sprint 4 — normas e implantação ISO

**Faz:** modelo, cinco fases, itens, snapshot, respostas, documentos, aprovação, progresso e Portal.  
**Testes:** admin/consultor/cliente, obrigatório textual/upload, rejeição com justificativa, reload.  
**Aceite:** progresso vem de registros persistidos e cliente não acessa outra implantação.  
**Não faz:** integração fiscal.

## Sprint 5 — Agenda, ritos e GED

**Faz:** Agenda por perfil, ritos ISO, adicionar tarefa à Agenda, histórico, GED/Storage.  
**Testes:** Dia/Semana/Mês/Lista, criar/mover/concluir, escopos e upload/download.  
**Aceite:** evento real, horário/fuso corretos, histórico e escopo comprovados.  
**Não faz:** recomendação inteligente.

## Sprint 6 — treinamentos e alocações

**Faz:** kickoff, planejamento, execução, presença, ocorrências, evidências e aprovação.  
**Testes:** fechamento só com documentos, conflito de alocação e crédito aprovado.  
**Aceite:** execução operacional completa e pronta para medição.  
**Não faz:** novos tipos de serviço fora do catálogo priorizado.

## Sprint 7 — medições e BM

**Faz:** competência, itens, totais backend, ajustes, BM, PDF e prévia de e-mail.  
**Testes:** duplicidade, competência fechada, valores, PDF e permissões.  
**Aceite:** BM reproduz contrato/execução e e-mail só muda para enviado com confirmação do provedor.  
**Não faz:** envio real se o provedor não estiver configurado.

## Sprint 8 — dashboards e relatórios

**Faz:** pendências, próximos passos, KPIs por perfil, previsto x realizado e histórico executivo.  
**Testes:** origem dos números, período, filtros e links profundos.  
**Aceite:** toda métrica tem contexto e navega para dados persistidos.  
**Não faz:** IA preditiva sem base histórica.

## Sprint 9 — homologação e go-live

**Faz:** repetir jornadas completas, visual, acessibilidade, performance, segurança, runbook e aceite executivo.  
**Testes:** suíte completa sem falha corrigível, 2 tenants, 8 perfis, Storage, PDF, console/rede.  
**Aceite:** checklist de go-live sem P0/P1 e rollback documentado.  
**Não faz:** publicar com migration pendente ou teste ignorado.

