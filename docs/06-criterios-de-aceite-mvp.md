# Critérios de aceite do MVP real

## Definição universal de pronto

Um módulo só é aceito quando possui tela e endpoint reais; validação; criação, listagem, visualização, edição e arquivamento conforme regra; persistência após reload e novo login; histórico; autorização no backend; tenant derivado da sessão; RLS/policies testados; loading, vazio, erro e sucesso após resposta; console/rede sem erro crítico; e teste automatizado ou E2E proporcional ao risco.

Não são evidência: build isolado, rota existente, dado fixo, mock, fallback, teste que não toca o backend, policy não executada ou status de arquivo local.

## Aceites por núcleo

| Núcleo | Aceite objetivo |
|---|---|
| Auth/fundação | login válido e inválido; sessão/reload/logout; usuário desativado bloqueado; tenant/perfil visíveis sem UUID; rota direta proibida; A não acessa B |
| CRM | lead, atividade, follow-up, busca/filtro, edição/arquivamento, conversão sem duplicidade e contato persistem |
| LPU/contratos | serviço real da LPU, preço histórico, quantidade/desconto autorizados, valor contratado preservado e contrato relacionado ao cliente |
| Projetos/operação | projeto, equipe, tarefa, dependência, prazo, status, agenda e progresso persistem; conclusão atualiza telas relacionadas |
| GED/Portal mínimo | documento/versionamento/autoria, Storage privado, signed URL expira; Cliente vê somente escopo autorizado e não edita o que é somente leitura |
| Medições | competência, atividade, quantidade, revisão, aprovação/contestação e encerramento persistem e respeitam perfil |

## Critérios de extensão

PDF e e-mail só são parte do release quando houver implementação real, provedor configurado, confirmação de entrega e histórico. Sem isso, devem ser marcados como extensão bloqueada, não como “aprovados”.

## Regressão obrigatória

Executar a sequência Lead→Cliente→Contrato→Serviço→Projeto→Tarefa→Agenda→Documento→Progresso, além de medição quando o Sprint 6 estiver incluído. Repetir com logout/login, reload, alteração manual de IDs, tenant A/B e perfil somente leitura.

