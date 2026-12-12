# Technical Baseline — Integral One 2.0

Data: 2026-11-28  
Escopo: diagnóstico sem alteração de código, banco ou produção.

## Estrutura observada

- `src/`: servidor, rotas de domínio, UI server-rendered e scripts de comportamento.
- `migrations/postgres/`: 65 migrations PostgreSQL numeradas.
- `tests/`: 33 arquivos de teste, incluindo integração, segurança, migrações, UI e domínios.
- `scripts/`: build, lint, typecheck, healthcheck, inventário/status/verificação/reparo de migrations e capturas E2E.
- `docs/` e `ESCOPO/`: documentação de produto, segurança, aceite, migrations, recuperação e go-live.
- `dist/`: artefato de build local.
- `public/`: assets públicos.

## Checks executados

| Check | Resultado | Observação |
|---|---|---|
| lint | APROVADO | 66 arquivos |
| typecheck | APROVADO | 96 arquivos |
| build | APROVADO | `build completed` |
| testes existentes | APROVADO | 118 pass, 0 fail, 0 skipped |
| `env:check` | APROVADO | Supabase REST HTTP 200; `DATABASE_URL` ausente |
| `supabase:health` | APROVADO | HTTP 200, sem prova de schema/RLS |
| `db:status` | ATENÇÃO | 001–060 confirmadas pelo histórico disponível; 061 divergente; 062–063 ausentes/não confirmadas; 064–065 não verificáveis |
| `db:verify` | BLOQUEADO | sem `DATABASE_URL`; REST anônimo não confirma catálogo PostgreSQL |

## Segurança e persistência

- Há validação de sessão, organização ativa, permissão e escopo nas rotas protegidas observadas.
- O cliente Supabase usa token de usuário; não foi encontrado `service_role` no código executável pesquisado.
- O runtime não contém adaptador SQLite conforme teste automatizado; existem referências legadas em documentação e um repositório PostgreSQL separado.
- RLS, policies, constraints, índices, Storage e histórico remoto não foram completamente verificáveis neste ambiente.

## Problemas estruturais observados

1. Composição concentrada em `src/server.js`, com muitos scripts inline e patches progressivos; isso dificulta isolamento de componentes e aumenta risco de ordem de montagem.
2. Existem variantes paralelas de UI para Agenda, Portal, Documentos, Implementações e Projetos (`*-ui`, `*-fixed`, `*-final`, `*-rebuild`), exigindo consolidação posterior, mas sem redesign nesta etapa.
3. `localStorage`/`sessionStorage` é usado para preferências e contexto de navegação; não deve ser tratado como persistência de negócio.
4. O Dashboard possui múltiplos scripts complementares e chamadas assíncronas; isso exige validação visual/E2E para evitar duplicidade ou renderização parcial.
5. APIs são registradas em `/api/...`, enquanto a especificação original recomenda `/api/v1/...`; é uma divergência de contrato, não um defeito automático do MVP atual.

## Limites desta baseline

- Não foi executado deploy.
- Não foi alterado código, migration ou dado.
- Não foi possível confirmar o schema remoto completo, RLS bilateral ou Storage privado.
- A execução E2E completa não é evidência verde nesta baseline; os testes locais automatizados foram aprovados, mas a publicação e UAT continuam pendentes.
