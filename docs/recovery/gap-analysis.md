# Gap Analysis — visão original versus estado atual

Data: 2026-11-28

## Lacunas P0/P1

| Prioridade | Lacuna | Impacto | Evidência | Correção necessária |
|---|---|---|---|---|
| P0 | Schema remoto, RLS e policies não podem ser confirmados | Risco de dados cruzados e migrations incompletas | `db:verify` bloqueado sem `DATABASE_URL` | Disponibilizar conexão PostgreSQL administrativa segura do projeto correto e executar `db:status`, `db:apply`, `db:verify` |
| P0 | Histórico de migration 061 divergente | Runner deve impedir aplicação cega | `DIVERGENCIA_CHECKSUM` | Reconciliar sem reescrever histórico nem apagar dados; registrar migration corretiva se necessário |
| P0 | 062–065 sem confirmação remota | Tabelas/campos de rastreabilidade e progresso podem faltar | `AUSENTE_OU_NAO_CONFIRMADA`/`NAO_VERIFICAVEL` | Aplicar/verificar em homologação e depois produção conforme runbook |
| P1 | Identidades independentes e dois tenants não estão comprovados | Não há homologação de isolamento bilateral | E2E local não substitui sessão remota independente | Criar usuários/tenants de homologação e testar leitura, edição, arquivamento e Storage cruzados |
| P1 | E2E completo não está verde | Fluxos principais não podem ser declarados aprovados | Execução recente apresentou falhas/instabilidade em cenários administrativos, agenda, contratos e CRM | Corrigir causas, estabilizar ambiente e repetir a suíte sem desabilitar testes |
| P1 | Storage privado e links assinados não confirmados | Risco de exposição documental | REST não confirma bucket/policies | Validar bucket, policies, expiração e download com perfis independentes |
| P1 | Arquitetura ampliada além do MVP | Aumenta superfície de risco e dispersa o foco | Migrations 019–065 e módulos especializados | Congelar evolução; priorizar somente fluxo vertical mínimo e segurança |

## Lacunas P2/P3

| Prioridade | Lacuna | Impacto | Decisão recomendada |
|---|---|---|---|
| P2 | API não segue integralmente o padrão original `/api/v1` e envelope `{data,meta}` | Evolução e integração ficam menos previsíveis | Manter compatibilidade no MVP; planejar versionamento após estabilização |
| P2 | Propostas/aceite formal do documento original não aparecem como domínio claramente separado | Fluxo comercial completo fica incompleto | Decidir se entra no MVP efetivo ou se o contrato será o ponto de fechamento |
| P2 | Observabilidade, rate limiting distribuído, backup e restauração não estão comprovados | Operação e recuperação ficam frágeis | Definir antes do go-live |
| P2 | E-mail e integração fiscal/Mega/Harpix não são fluxo aprovado | Fechamento financeiro automático não pode ser prometido | Tratar como preparação/roadmap, não como pronto |
| P3 | Padronização estrutural total da UI e remoção de camadas históricas | Custo de manutenção e regressões visuais | Não fazer antes do MVP; corrigir somente regressões críticas |
| P3 | Treinamentos e alocações | Fora do MVP original e sem homologação remota | Manter fora do núcleo até decisão formal |

## Contradições que exigem decisão de produto

1. O documento original chama boletins, medições, treinamentos, portal completo e alocações de “fora do MVP”; o código atual contém implementações parciais desses módulos.
2. O objetivo executivo posterior prioriza fechamento mensal/BM, mas isso não fazia parte do MVP original.
3. Existem perfis operacionais mais detalhados no código/documentação recente do que a matriz original de sete papéis.
4. Há documentação histórica com estados anteriores; nenhum desses estados deve ser usado como aprovação atual.

## Critério de saída da recuperação

O gap P0/P1 só estará encerrado quando o fluxo `Lead → Cliente → Contrato → Norma → Implantação ISO → Tarefas → Documentos → Agenda → Progresso` passar no navegador, com dados persistidos, migrations confirmadas, RLS/Storage testados com dois tenants e regressão automatizada verde.
