# Integral One V2 — PostgreSQL local

## Diagnóstico

Confirmado em 2026-11-16:

- Node.js/npm: disponíveis;
- Docker: ausente;
- Docker Compose: ausente;
- `psql`: ausente;
- `pg_isready`: ausente;
- Supabase: não utilizado nesta fase;
- serviço Windows PostgreSQL: não verificável por falta de privilégio do gerenciador de serviços.

## Estado

`BLOQUEIO DE INSTALAÇÃO — é necessária permissão administrativa para instalar Docker Desktop.`

## Preparação realizada

- `docker-compose.yml` criado com PostgreSQL 16, volume persistente, healthcheck, porta e rede isolada.
- `.env.example` documenta os nomes das variáveis.
- `.env.local` não foi criado para evitar senha inventada.
- scripts `db:local:up`, `db:local:down` e `db:local:health` foram documentados.

## Tentativa de instalação

O pacote oficial `Docker.DockerDesktop` foi encontrado pelo `winget` e o instalador foi baixado com hash verificado. A instalação não prosseguiu porque solicitou execução como administrador. A tentativa foi encerrada sem alterar instalações existentes.

Comando reproduzível para um administrador executar conscientemente:

```powershell
winget install --id Docker.DockerDesktop --exact --accept-package-agreements --accept-source-agreements
```

## Próxima ação

Instalar/ativar Docker Desktop ou PostgreSQL local. Depois, preencher `.env.local` com uma senha local escolhida pelo responsável e executar os comandos do README.
