# Integral One — Sprint 01: diagnóstico e backlog real

Data da inspeção: 12/12/2026

## Escopo e evidências

- Checkout inspecionado: `INTEGRAONE_V2`.
- O diretório do projeto não contém `.git`; portanto, não foi possível confirmar commit, branch ou divergência do repositório a partir deste checkout.
- `src/`: 80 arquivos JavaScript.
- `tests/`: 61 arquivos `.mjs`, incluindo testes unitários, integração e E2E.
- Migrations locais: 80 arquivos em `migrations/postgres`, numeradas de 001 a 080, além de arquivos em `migrations/` na raiz. A existência das duas raízes exige uma fonte canônica explícita.
- `vercel.json` existe e encaminha todas as rotas para `api/index.js` com os arquivos públicos e migrations incluídos.
- `.env.local` existe, mas não contém `DATABASE_URL`; `psql`, `pg_isready` e Supabase CLI não estão disponíveis.
- `SUPABASE_URL` e `SUPABASE_PROJECT_REF` apontam para `ovqjsrtjfonacmegjpzp`; a resolução do host falhou com `ENOTFOUND` durante `env:check`, `db:status` e testes de integração.

## Verificações executadas

| Verificação | Resultado |
|---|---|
| lint | passou — 74 arquivos analisados |
| typecheck | passou — 106 arquivos analisados |
| build | passou |
| testes locais | 130 passaram, 3 falharam por indisponibilidade DNS/Supabase |
| `env:check` | executou; apontou variáveis operacionais ausentes |
| `db:verify` | bloqueado; `DATABASE_URL` ausente; schema remoto não executado |
| `db:status` | bloqueado por `ENOTFOUND` no projeto configurado |
| `db:doctor` | CLI indisponível ou não autenticada; execução interrompida por timeout |

Os três testes que falharam foram a integração real com Supabase, login real de integração e a prova independente de isolamento. Isso não é falha equivalente do código local: é ausência de prova do ambiente remoto.

## Mapa do produto contra o fluxo principal

| Módulo | Estado real local | Evidência / limite |
|---|---|---|
| Autenticação e sessão | parcialmente funcionando | fluxo e guards existem; login real depende do Supabase inacessível |
| Perfis, permissões e tenants | parcialmente funcionando | associação, escopos e guards persistidos no código/migrations; RLS bilateral não confirmado remotamente |
| Leads e CRM | parcialmente funcionando | CRUD, conversão, atividades e isolamento estão implementados e cobertos localmente; persistência remota não comprovada |
| Clientes e contatos | parcialmente funcionando | CRUD e vínculos existem; dependem do contexto remoto para homologação |
| Contratos | parcialmente funcionando | itens, histórico, parcelas e validações existem; cadeia real não foi executada no banco remoto |
| Catálogo/LPU e serviços | parcialmente funcionando | catálogo, preço, histórico e modelos operacionais existem; fonte remota ainda não confirmada |
| Projetos e tarefas | parcialmente funcionando | tarefas, dependências, histórico e progresso existem; E2E autenticado bloqueado |
| Implantação ISO | parcialmente funcionando | modelo, fases, snapshot, tarefas, documentos e progresso possuem código e migrations; schema remoto não confirmado |
| Agenda e ritos | parcialmente funcionando | visões, recorrência, vínculos e histórico existem; migrations 059/071/077 precisam ser confirmadas remotamente |
| GED/documentos | parcialmente funcionando | upload, versões, aprovação e download assinado existem; bucket privado e policies remotas não confirmados |
| Treinamentos | parcialmente funcionando | jornada, evidências, presença e medição possuem implementação local; integração remota bloqueada |
| Alocações | parcialmente funcionando | escala, presença, ajustes e aprovação existem; BM remoto não validado |
| Medições | parcialmente funcionando | entidades, idempotência, estados e cálculo existem; execução real depende do schema remoto |
| Boletim de medição | parcialmente funcionando | geração de PDF persistido e preparação de e-mail existem; provedor e Storage não confirmados |
| Dashboard | parcialmente funcionando | consultas autorizadas e indicadores existem; carregamento por perfil/tenant não foi validado com sessão real |
| Portal do cliente | parcialmente funcionando | escopo, aprovações e downloads existem; autenticação externa/RLS remoto não comprovados |
| Administração | parcialmente funcionando | organizações, membros, perfis, branding e auditoria possuem telas e endpoints; falta validação remota |
| E-mail | bloqueado externamente | `RESEND_API_KEY` e `RESEND_FROM` não configurados; o código não deve declarar envio real |
| SQLite/mocks de runtime | não encontrado como dependência de runtime | testes verificam ausência de adaptador SQLite; fixtures aparecem em E2E e não são evidência de produção |

## Riscos e defeitos classificados

### P0 — bloqueia segurança/publicação

1. **Schema remoto não confirmado** — `DATABASE_URL` ausente, DNS do Supabase falhando e CLI indisponível/não autenticada. Não é possível confirmar migrations, constraints, RLS, policies, Storage ou persistência.
2. **Isolamento bilateral não homologado** — o teste independente de tenants falha antes da prova por não alcançar o Supabase. O código possui guards, mas isso não substitui a prova real.
3. **Rastreabilidade de versão incompleta** — o diretório do projeto não possui `.git`; não há commit confiável para relacionar código, build e publicação.

### P1 — bloqueia homologação do MVP

4. **Duas raízes de migrations** — há arquivos em `migrations/` e `migrations/postgres/`. O runner canônico precisa ser formalmente definido para evitar aplicação parcial ou duplicada.
5. **Storage privado não confirmado** — o código prevê bucket/policies, mas a existência e as permissões remotas não foram verificadas nesta inspeção.
6. **Fluxo vertical não executado com persistência real** — Lead → Cliente → Contrato → Serviço → Projeto/Execução → Agenda → Documentos → Validação → Medição → BM permanece apenas parcialmente comprovado por testes locais.

### P2 — risco operacional importante

7. **E-mail de BM depende de configuração externa** — envio deve permanecer explicitamente bloqueado enquanto o provedor não estiver configurado.
8. **Inventário de endpoints e telas é amplo e distribuído** — há muitos módulos injetados por scripts; o próximo ciclo deve manter uma matriz canônica para evitar duplicidade de renderizadores.
9. **Testes E2E dependem de fixtures e sessão remota** — testes locais de contrato, CRM, Agenda e ISO não substituem execução com usuários independentes e dois tenants.

### P3 — melhoria posterior

10. Consolidar documentação histórica e eliminar referências duplicadas somente depois de definir a fonte de verdade e sem apagar evidência.

## Plano priorizado, com dependências

1. **Recuperar acesso ao Supabase correto**: confirmar URL/projeto, DNS, sessão CLI e credencial PostgreSQL privilegiada. Dependência de todos os itens seguintes.
2. **Definir a fonte canônica de migrations**: usar `migrations/postgres` como candidato técnico, comparar os arquivos de raiz, validar checksums e não editar histórico aplicado.
3. **Executar `db:status`, `db:verify`, `db:inventory` e `db:doctor` no projeto correto**; confirmar tabelas, colunas, FKs, índices, RLS, policies, funções e Storage.
4. **Aplicar somente migrations pendentes**, sem `DROP`, e validar especialmente 059, 065, 074, 077, 078, 079 e 080, pois são as que tratam dos bloqueios registrados de Agenda, ISO, Storage e tenant ativo.
5. **Criar/confirmar fixtures de homologação independentes**: dois tenants, perfis separados e usuários não compartilhados.
6. **Repetir testes negativos de RLS e Storage**: leitura, escrita, acesso por ID alterado e download cruzado entre tenants.
7. **Executar o fluxo vertical completo persistido**, recarregando entre cada transição e conferindo os módulos relacionados.
8. **Corrigir apenas os defeitos P0/P1 encontrados nessa execução** e repetir lint, typecheck, build, testes e E2E.
9. **Reestabelecer rastreabilidade**: recuperar ou inicializar controle Git no checkout correto, registrar commit, versão e origem do build.
10. **Só então preparar homologação/publicação** com backup, rollback, variáveis por ambiente, smoke test e evidência separada de cada perfil.

## Conclusão

O produto local não está vazio: existe uma base ampla de frontend, backend, migrations, testes e integrações para o fluxo principal. Porém, a classificação correta do estado atual é **parcialmente funcionando**, não “validado”, porque o ambiente remoto não está alcançável e o checkout não permite rastrear uma versão Git. O próximo passo obrigatório é desbloquear e confirmar o Supabase; implementar novas funcionalidades antes disso aumentaria o risco de divergência entre código e banco.
