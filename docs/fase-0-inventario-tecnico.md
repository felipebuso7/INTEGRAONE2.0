# Fase 0 — Inventário técnico e plano de estabilização

**Data da inspeção:** 2026-12-01  
**Escopo:** inventário sem criação de funcionalidades.  
**Base analisada:** código local, scripts, migrations, testes e verificações remotas permitidas pela configuração atual.

## 1. Evidências e limites

Comandos executados nesta fase:

- `npm run env:check`
- `npm run db:doctor`
- `npm run db:verify`
- `npm run lint`
- `npm run typecheck`
- `npm run build`
- `npm test`
- inspeção de `src`, `migrations/postgres`, `tests`, `scripts`, `docs` e `package.json`.

O projeto contém 76 arquivos em `src`, 78 migrations PostgreSQL e 60 arquivos de teste. O diretório atual não possui `.git`; portanto, não há commit local verificável neste checkout.

O Supabase está configurado como `ovqjsrtjfonacmegjpzp`, mas o CLI autenticado só lista `fdnqxpvgviigkrctsibo` e `bkhcnqkhiablstdqdyic`. `DATABASE_URL`, `psql`, `pg_isready` e o binário `supabase` não estão disponíveis. A conexão REST responde, mas não é evidência suficiente para confirmar histórico, constraints, índices, RLS ou policies.

Foi confirmado por Storage REST que o bucket privado `integralone-documents` não existe no projeto configurado (`404 NoSuchBucket`). A migration corretiva local 078 existe, mas não foi marcada nem aplicada remotamente.

## 2. Estado real por domínio

| Domínio | Classificação atual | Evidência / limitação |
|---|---|---|
| Inicialização, sessão e AppShell | Persistido e funcional localmente; segurança remota pendente | lint, typecheck, build e testes locais passam; não há validação bilateral remota |
| Tenants, perfis e permissões | Parcialmente funcional | código, migrations e testes de escopo existem; RLS real não foi confirmado |
| CRM, clientes, contratos e serviços | Parcialmente funcional | endpoints, telas e testes existem; aplicação remota das migrations não é verificável |
| Norma modelo e implantação ISO | Funcional localmente / parcial no remoto | criação, cinco fases, cópia versionada e isolamento foram exercitados em E2E; execução documental depende do Storage |
| Tarefas e progresso ISO | Parcialmente funcional | regras e cálculo estão no código/testes; não houve confirmação remota completa nem UAT por todos os perfis |
| Agenda e ritos | Parcialmente funcional | grade e endpoints existem; E2E remoto falha porque `calendar_events.periodicity` não está no schema cache |
| GED e Portal | Parcialmente funcional | fluxos de aplicação existem; bucket remoto ausente bloqueia upload/download real |
| Treinamentos e alocações | Parcialmente funcional | testes locais e modelos existem; não há E2E completo com usuários independentes |
| Medições e BM | Parcialmente funcional | regras e testes locais existem; cadeia real cliente–contrato–serviço não foi confirmada no remoto |
| Dashboard e métricas | Parcialmente funcional | queries e testes locais existem; consistência intermodular remota não está provada |
| Migrations e operação de banco | Quebrada/bloqueada externamente | 78 migrations locais; divergência de checksum na 061 e várias posteriores não confirmadas |
| Deploy, backup e rollback | Inexistente como evidência operacional | sem commit local, destino/backup/rollback e schema remoto confirmado |

## 3. Backend, frontend e rotas

Há backend HTTP e módulos de CRM, contratos, serviços, projetos, agenda, normas, implantações, documentos, portal, treinamentos, alocações, medições e dashboard. Há telas correspondentes e testes estáticos/integração para grande parte deles.

Não há evidência suficiente para chamar qualquer módulo inteiro de “somente visual” ou “somente backend” sem uma matriz de rotas executada contra o banco remoto. O risco existente é de divergência entre tela e schema remoto: foi observado concretamente na Agenda (`periodicity`) e no Storage.

Foram encontrados arquivos de variantes e experimentos UI, incluindo `agenda-ui-fixed.js`, `agenda-ui-final.js`, `agenda-interface-rebuild.js`, `implementations-ui-fixed.js`, `implementations-ui-final.js`, `portal-ui-timeout.js`, `portal-ui-final.js`, `projects-ui-fixed.js`, `trainings-ui-sanitized.js`, `self-explanatory*.js`, `spatial-runtime.js` e `geometry-runtime.js`. Eles são duplicados ou experimentais até que a matriz de imports confirme referências; não devem ser apagados nesta fase.

Também há artefatos gerados e bundles SQL na raiz. A remoção/quarentena é necessária, mas somente depois de confirmar que não são usados pelo runner ou pelo deploy.

## 4. Testes e qualidade local

- Lint: aprovado.
- Typecheck: aprovado em 101 arquivos.
- Build: aprovado.
- Testes locais: 131 aprovados, 0 falhas.
- E2E ISO de modelo, fases, implantação, cópia versionada e isolamento: aprovado no escopo exercitado.
- E2E de upload/aprovação: bloqueado pelo bucket remoto ausente.
- E2E de Agenda: bloqueado por coluna remota `calendar_events.periodicity` ausente no schema cache.
- E2E de medições: não confirmado por ausência da cadeia real necessária.
- UAT com Administrador, Comercial, Consultor, Gestor, Financeiro, Auditor e Cliente independentes: não executado; só há duas contas E2E configuradas.

Portanto, os resultados locais demonstram qualidade do código em isolamento, mas não homologação SaaS ponta a ponta.

## 5. O que corrigir, remover e manter

### Corrigir primeiro

1. Identidade do projeto Supabase e acesso privilegiado PostgreSQL.
2. Divergência da migration 061 e aplicação/validação ordenada das 062–078.
3. Schema de Agenda, incluindo `periodicity` e `recurrence_config`.
4. Bucket privado e policies do Storage.
5. RLS e escopos positivos/negativos com dois tenants.
6. Fixtures e usuários independentes para UAT.
7. Reexecução dos fluxos ISO, Agenda, GED, Portal, medição e BM no remoto.

### Não remover nesta fase

Não há autorização para apagar código, migrations, dados ou variantes UI. A próxima fase deve identificar imports efetivos; só então os arquivos mortos podem ser movidos para uma área de arquivo versionada.

### MVP obrigatório

Sessão/tenant/RLS; Lead → Cliente → Contrato → Serviço; Norma → Implantação → Tarefas → Documentos → Aprovação → Progresso; Agenda; Portal/GED; medição/BM; histórico; Storage privado; pipeline de migrations; backup, rollback, healthcheck e observabilidade.

## 6. Bloqueios externos objetivos

- Conta Supabase autenticada não possui acesso demonstrado ao projeto configurado, ou o projeto configurado está incorreto.
- Falta `DATABASE_URL`/acesso PostgreSQL privilegiado para aplicar e confirmar migrations.
- Bucket `integralone-documents` ausente no remoto.
- Schema remoto não confirma `calendar_events.periodicity`.
- Não há usuários independentes para UAT de todos os perfis.
- Não há commit local verificável nem evidência de backup/rollback/deploy.

## 7. Plano obrigatório de estabilização

1. Congelar novas funcionalidades e registrar o artefato como baseline.
2. Confirmar com o responsável do ambiente se `ovqjsrtjfonacmegjpzp` é o projeto correto; corrigir URL/ref se não for.
3. Autenticar o CLI na conta proprietária ou fornecer `DATABASE_URL` com privilégio suficiente, sem expor segredo em logs.
4. Executar `db:status`, resolver a divergência de checksum da 061 e verificar a ordem/dependências das 062–078.
5. Aplicar apenas migrations pendentes, sem DROP, e confirmar tabelas, colunas, FKs, índices, RLS e policies por PostgreSQL.
6. Aplicar a reconciliação não destrutiva do Storage e confirmar bucket privado, upload, download autorizado e download negado.
7. Reexecutar Agenda e ISO contra o schema remoto; corrigir migrations não aplicadas, não o frontend para mascarar divergências.
8. Criar usuários independentes de homologação para os sete perfis e dois tenants; executar testes bilaterais de URL, endpoint, RLS e Storage.
9. Executar os fluxos verticais comerciais, ISO, Agenda/GED/Portal e medição/BM com refresh e histórico; registrar evidências e severidade.
10. Corrigir P0/P1, rodar lint/typecheck/build/testes/E2E e repetir regressão.
11. Criar commit/tag da versão aprovada; confirmar backup, rollback, domínio, variáveis e monitoramento.
12. Publicar primeiro em homologação, executar smoke test e somente então liberar produção.

**Decisão da Fase 0:** não iniciar novas funcionalidades antes dos passos 2–8. O produto possui base local testável, mas ainda não há evidência suficiente para afirmar que o SaaS está operacional no Supabase remoto.
