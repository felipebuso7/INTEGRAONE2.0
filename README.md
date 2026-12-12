# Integral One V2

Fundação técnica e primeiro módulo CRM preparados para PostgreSQL local real.

## Estado atual

O backend usa exclusivamente o Data API do Supabase com autenticação por sessão. SQLite não faz parte do runtime.

## Pré-requisitos

- Node.js 24+;
- npm;
- Docker Desktop com Compose, ou PostgreSQL 16+ instalado com `psql` e `pg_isready`.

No ambiente atual, Docker/PostgreSQL não estão instalados. A tentativa oficial via `winget` chegou ao instalador do Docker Desktop, mas parou por exigir permissão administrativa.

Instalação, quando executada por um administrador:

```powershell
winget install --id Docker.DockerDesktop --exact --accept-package-agreements --accept-source-agreements
```

## Configuração local

1. Copie `.env.example` para `.env.local`.
2. Defina uma senha local somente em `.env.local`.
3. `DATABASE_URL` é opcional; use-a apenas para PostgreSQL direto. O modo oficial atual usa Supabase REST.
4. Verifique:

```powershell
npm run env:check
```

## Com Docker

```powershell
npm run db:inventory
npm run db:status
npm run db:verify
npm run db:apply
npm start
```

Parar preservando o volume:

```powershell
npm run db:local:down
```

## Validação

```powershell
npm test
npm run typecheck
npm run lint
npm run build
```

As migrations PostgreSQL estão em `migrations/postgres/` e devem ser aplicadas no projeto Supabase correto antes dos testes de integração. O estado canônico do MVP, incluindo evidências e bloqueios remotos, está em [`docs/56-mvp-consolidado.md`](docs/56-mvp-consolidado.md); relatórios numerados anteriores são históricos.

O pipeline canônico é `db:inventory` → `db:status` → `db:verify` → `db:apply`. O inventário carrega automaticamente todas as migrations PostgreSQL numeradas em `migrations/postgres/`, calcula checksum e detecta duplicidades/redefinições. `db:status` pode usar REST apenas para indicar estrutura acessível; isso nunca é tratado como migration aplicada. `db:verify`, `db:repair` e `db:apply` exigem `DATABASE_URL` PostgreSQL administrativa segura para confirmar histórico, constraints, índices, RLS e policies. Sem essa conexão, o processo falha explicitamente e não marca nada como aplicado.

## Supabase futuro

Quando a conta existir, o mesmo schema/policies PostgreSQL deve ser revisado e aplicado no projeto V2 confirmado. Nenhuma chave Supabase é necessária para o desenvolvimento local.
