# Relatório consolidado pré-homologação

**Data:** 2026-11-26  
**Projeto:** Integral One V2  
**Ambiente local:** `http://localhost:3000`  
**Ambiente remoto configurado:** Supabase via REST; projeto configurado no `.env.local`  
**Conclusão executiva:** não recomendado liberar para homologação formal ainda.

## 1. Estado atual do sistema

O código local possui uma base ampla de CRM, contratos, serviços, normas, implantações ISO, tarefas, Agenda, GED, Portal, treinamentos, alocações, medições e boletins. A suíte local estrutural está verde, mas isso não comprova que o schema remoto esteja sincronizado nem que os fluxos completos estejam homologados no navegador.

Os principais bloqueios são objetivos:

- `DATABASE_URL` não está configurada; portanto o schema remoto, RLS, policies, constraints, índices e Storage não foram auditados por conexão administrativa.
- `db:status` aponta divergência na migration 061, ausência/não confirmação das 062 e 063 e impossibilidade de verificar 064 e 065.
- O E2E ISO retorna HTTP 400 porque o PostgREST remoto não encontra `standard_items.depends_on_item_id`.
- O E2E administrativo tem um cenário aprovado de isolamento bilateral, mas o cenário de desativação de perfil ainda falha no navegador.

## 2. Funcionalidades realmente funcionando

Consideradas funcionando no limite da evidência local:

- build, lint e typecheck;
- autenticação básica e bootstrap coordenado em smoke local;
- regras estruturais de permissões e perfis;
- proteção de tenant derivada no backend;
- CRM, clientes, contratos, LPU, projetos, tarefas, normas, implantações, Portal, treinamentos, alocações, medições e BM em testes estruturais locais;
- cálculo de progresso e persistência representados por endpoints e testes locais;
- geração de PDF e preparação de e-mail sem envio artificial, conforme testes estruturais.

Isso não equivale a aprovação operacional ponta a ponta.

## 3. Funcionalidades parcialmente funcionando ou não homologadas

- Fluxo ISO completo: bloqueado pela migration 065 remota.
- Upload/download e Storage privado: estrutura local verificada, homologação remota não confirmada.
- RLS e policies: existem migrations e testes de código, mas falta confirmação administrativa e testes completos contra o schema remoto.
- Desativação de perfil: cenário E2E ainda falha; não deve ser considerado aprovado.
- Treinamento, alocação, medições, BM, PDF, Portal e Agenda: possuem cobertura local/estrutural, mas não receberam aprovação formal completa navegador + banco + tenant nesta rodada.
- Dashboards e contagens: lógica local coberta; reflexo completo com dados remotos ainda não aprovado.

## 4. Migrations

### Confirmadas pelo inventário local/histórico disponível

As migrations 001 a 060 aparecem como `APLICADA_CONFIRMADA` no `npm run db:status`. Essa confirmação é a informação disponível no histórico local, não uma nova inspeção administrativa do Postgres remoto.

### Divergentes, pendentes ou não verificáveis

| Migration | Situação | Evidência |
|---|---|---|
| 061 | Divergência de checksum | `npm run db:status` |
| 062 | Ausente ou não confirmada | probe de `implementation_approvals` |
| 063 | Ausente ou não confirmada | probe de `implementation_questions` |
| 064 | Não verificável | sem `DATABASE_URL` |
| 065 | Não verificável/não aplicada no schema consumido | E2E HTTP 400 para `depends_on_item_id` |

Não foi marcada nenhuma migration como aplicada sem confirmação remota.

## 5. Tabelas, RLS e Storage

As tabelas e policies aparecem cobertas por migrations e testes estruturais locais para organizações, CRM, contratos, projetos, normas, implantações, documentos, Portal, treinamentos, alocações, medições e boletins.

RLS e Storage remoto: **não confirmados**. O comando `npm run db:verify` encerra com `DATABASE_URL ausente` e registra que REST anônimo não prova histórico, constraints, índices, RLS ou policies.

## 6. Perfis e tenants

Perfis previstos no código: Administrador, Comercial, Consultor, Financeiro, Auditor, Gestor de Projetos, Cliente/Visualizador e perfis operacionais relacionados.

- Testes estruturais de segregação: aprovados.
- Dois tenants independentes com usuários A/B: teste bilateral de leitura/edição/arquivamento de lead aprovado no primeiro cenário E2E administrativo.
- Matriz completa de todos os perfis em todas as áreas: não aprovada.
- Escopo por cliente, projeto, obra e contrato: não homologado integralmente no navegador.

## 7. E2E aprovados e reprovados

### Aprovados

- Cenário administrativo de isolamento entre dois tenants: aprovado após correções no teste de bootstrap e no cleanup de arquivamento.
- Suíte Node local: 118/118 aprovados.

### Reprovados

- E2E ISO: HTTP 400 — `Could not find the 'depends_on_item_id' column of 'standard_items' in the schema cache`.
- Cenário administrativo de desativação de usuário: falha ao confirmar o estado/retorno visual após alteração.

### Ignorados ou não testados

- Qualquer cenário que dependa de `DATABASE_URL`, service role, histórico remoto, RLS administrativo ou Storage privado não foi aprovado; a razão é ausência de conexão administrativa verificável.
- Fluxos formais completos de Portal, GED, treinamento, alocação, medições, BM e PDF não foram aprovados como jornada de produção nesta consolidação.

## 8. Erros encontrados e corrigidos

- Corrigida expectativa E2E que assumia `Minha conta` como primeira tela; o sistema direciona ao Dashboard.
- Corrigido teste E2E de fases ISO, que tentava recriar fases automaticamente criadas.
- Corrigida UI de arquivamento de lead para enviar motivo e justificativa exigidos pelo backend.
- Corrigido teste de arquivamento de cleanup para usar justificativa.
- Adicionada validação no backend para não retornar sucesso quando a atualização de membro não retorna registro persistido.
- Removidos logs temporários de diagnóstico do teste ISO.

## 9. HTTP e infraestrutura

- HTTP 200: observado em login e endpoints de sessão nas execuções locais.
- HTTP 400: confirmado no E2E ISO pela coluna remota ausente; também observado em tentativas de arquivamento sem justificativa antes da correção do teste/UI.
- HTTP 403: esperado e coberto em regras de permissão/isolamento; aprovação remota completa ainda pendente.
- HTTP 404: rotas protegidas e IDs fora do escopo possuem tratamento no código; matriz integral navegador não aprovada.
- HTTP 500: não há falha determinística confirmada nas suítes locais; deve ser verificado na homologação formal.
- HTTP 503: o runner remoto/verify fica bloqueado por ausência de `DATABASE_URL`; isso é bloqueio de verificação, não prova de indisponibilidade do Supabase.

## 10. Login, UI e performance

- Login: smoke local validou sessão, bootstrap, tenant e shell; E2E apresentou instabilidade de tempo de inicialização, mitigada no teste por espera do estado `ready`.
- UI: primeiro carregamento possui estados coordenados de sessão, permissões e shell; não há aprovação visual formal de todos os módulos nesta rodada.
- Performance: não foi executado um orçamento formal de Core Web Vitals, carga ou concorrência; status não testado.
- Console/rede: há respostas 401 esperadas durante verificações sem sessão; não há autorização para classificar todos os avisos como regressões resolvidas.

## 11. Riscos de segurança e dados

- Risco alto: RLS remoto não confirmado administrativamente.
- Risco alto: Storage privado e URLs assinadas não confirmados no projeto remoto.
- Risco alto: migrations divergentes ou incompletas podem gerar comportamento diferente entre local e Supabase.
- Risco médio: cenário de desativação de perfil ainda sem aprovação E2E.
- Risco médio: registros de homologação e fixtures existentes exigem limpeza controlada e rastreável antes de produção.

## 12. Bloqueios externos e ações necessárias

1. Configurar `DATABASE_URL` administrativa do projeto Supabase correto, sem expor segredo em logs.
2. Reconciliar checksum da 061 e aplicar/confirmar 062–065 sem `DROP` destrutivo.
3. Confirmar `standard_items.depends_on_item_id`, tipo, FK, índice e schema cache após a 065.
4. Executar consulta administrativa de RLS, policies, constraints e Storage.
5. Reexecutar E2E dos sete perfis, dois tenants e Storage.
6. Corrigir e repetir o cenário de desativação de perfil.

## 13. Decisão de liberação

**Não liberar para homologação formal nem produção neste momento.** O código local está compilável e a suíte estrutural está verde, porém há bloqueios remotos e E2E críticos sem aprovação.

## Tabela executiva final

| Item | Status | Evidência | Risco | Ação |
|---|---|---|---|---|
| Build | Aprovado | `npm run build` | Baixo | Manter no CI |
| Lint | Aprovado | `npm run lint` | Baixo | Manter no CI |
| Typecheck | Aprovado | `npm run typecheck` | Baixo | Manter no CI |
| Testes locais | Aprovado | 118/118 | Médio | Complementar com E2E |
| Login/bootstrap | Corrigido, ainda requer regressão | smoke local + E2E instável | Médio | Repetir com rede lenta |
| CRM comercial | Parcialmente funcionando | testes e rotas locais | Médio | Executar jornada formal |
| Norma/implantação ISO | Reprovado | HTTP 400 por coluna ausente | Alto | Aplicar/confirmar migration 065 |
| Agenda | Parcialmente funcionando | estrutura e E2Es existentes | Médio | Validar com dados persistidos |
| GED/Portal | Não testado formalmente | testes estruturais | Alto | Validar Storage e escopo |
| Treinamento/alocação | Não testado formalmente | testes estruturais | Alto | Executar jornadas completas |
| Medição/BM/PDF | Não testado formalmente | testes estruturais | Alto | Validar fechamento financeiro |
| RLS | Bloqueado externamente | `db:verify` sem `DATABASE_URL` | Alto | Conexão administrativa |
| Storage | Bloqueado externamente | sem validação remota autorizada | Alto | Testar bucket privado e URLs |
| Dois tenants | Aprovado parcialmente | E2E bilateral de lead | Alto | Expandir a todos os módulos |
| Perfis | Parcialmente funcionando | segregação estrutural | Alto | E2E por perfil |
| Desativação de usuário | Reprovado | E2E falha no estado visual | Alto | Corrigir e reexecutar |
| Performance | Não testado | nenhum orçamento formal | Médio | Executar medição de carga |
| Liberação | Reprovada | bloqueios acima | Alto | Resolver P0/P1 e repetir homologação |
