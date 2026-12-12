# GINTEGRAL / Integral One V2 — auditoria de prontidão

Data da verificação: 2026-11-19. Ambiente local: `http://127.0.0.1:3001`. Este documento separa evidência local de confirmação remota.

## Resultado executivo

O código local compila, o lint, o typecheck e os testes unitários passam. A suíte E2E completa foi executada sem `skip`, mas terminou com 10 falhas em 15 cenários; portanto o produto não está liberado para homologação. As falhas são principalmente dependências remotas ausentes/não confirmadas e um bloqueio de identidade no Portal. O teste permanente de regressão visual foi corrigido e passou isoladamente (2/2).

## Evidências executadas

| Verificação | Resultado | Evidência |
|---|---|---|
| Variáveis e conexão Supabase | aprovado localmente | `npm run env:check` |
| Lint | aprovado | `npm run lint` |
| Typecheck | aprovado | `npm run typecheck` |
| Build | aprovado | `npm run build` |
| Testes unitários/integração locais | aprovado | `npm test`: 82/82, sem ignorados |
| Regressão visual login/sidebar | aprovado | `tests/e2e/visual-bugfix.spec.mjs`: 2/2 |
| E2E completo | reprovado | 5/15 aprovados; 10 falhas |
| Verificação de migrations | reprovado/bloqueado | `npm run db:status` e `npm run db:verify` |
| Auditoria de endpoints | não executável | `scripts/endpoint-audit.mjs` não existe |

## Falhas reproduzidas

- `agenda-real.spec.mjs`: POST `/api/agenda/events` respondeu 503.
- `agenda-a3-interactions.spec.mjs`: a criação rápida não abriu o popover esperado após clique na grade; requer investigação funcional separada.
- `contracts-crud.spec.mjs` e `crm-contract-flow.spec.mjs`: os testes ainda esperam o heading legado `Minha conta` após login, enquanto o requisito atual direciona para Dashboard; o contrato de teste está desalinhado com a regra de produto.
- `projects-crud.spec.mjs`: POST `/api/teams/:id/members` respondeu 503.
- `measurements-real.spec.mjs`: associação de membro à equipe respondeu 503.
- `standards-implementations.spec.mjs`: POST `/api/projects` respondeu 503.
- `portal-real.spec.mjs`: o usuário E2E não chegou ao heading `Projetos autorizados`; identidade/escopo de Portal não está comprovado.
- `admin-tenancy.spec.mjs`: teste de isolamento excedeu o timeout durante a tentativa de edição cruzada; não é evidência de aprovação bilateral.
- `public-signup-disabled.spec.mjs`: o teste procura o heading legado `Acesso`, inexistente na tela de login atual. O fluxo de cadastro público continua protegido por endpoint, mas o contrato de UI do teste precisa ser atualizado sem relaxar a proteção.
- Após a correção do Dashboard, `npm test` foi reexecutado: 81/82 passaram; o único teste reprovado (`phase-6c-independent.test.mjs`) confirmou novamente que os usuários A/B usam o mesmo `organization_id` remoto.

## Estado remoto conhecido

- As migrations 029 e 032 não estão confirmadas remotamente; as quatro tabelas operacionais esperadas aparecem ausentes no status REST anônimo.
- A migration 033 possui tabelas acessíveis em consultas anteriores, mas os fluxos dependentes ainda retornam 503 no E2E.
- Storage privado e suas policies não foram validados com uma sessão autenticada de usuário; REST anônimo não é evidência suficiente.
- Perfis independentes para Financeiro, Consultor, Auditor, Gestor de Projetos e Cliente, bem como Tenant A/B realmente distintos, não foram confirmados.
- PDF real, provedor de e-mail e ambiente publicado de homologação não têm evidência válida nesta execução.

## Administrador Master

Com sessão autenticada do usuário E2E A, a API administrativa respondeu 200 e identificou a organização `IntegraOne E2E A`, com papel `organization_admin`. Foram listados três membros ativos, com papéis `operational`, `organization_admin` e `commercial`, mas os e-mails dos membros não foram retornados pelo endpoint. Não foi possível confirmar com segurança um usuário `master_admin`; portanto nenhum e-mail é declarado como Administrador Master.

## Decisão

**Não aprovado para homologação.** O bloqueio não é o build local; é a ausência de confirmação/aplicação remota das migrations, a falta de identidades/escopos independentes e os 503 do núcleo operacional. A ação mínima externa é aplicar/verificar as migrations no projeto Supabase correto com credencial administrativa de migração, provisionar usuários independentes em dois tenants e repetir os E2E com sessões reais sem Service Role.
