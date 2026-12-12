# Integral One V2 — Configuração de ambiente

## Diagnóstico confirmado

Raiz: `C:\Users\felipe.buso_tothetop\Desktop\Codex\INTEGRAONE_V2`.

Existe somente `.env.example`; não existe `.env` nem `.env.local`. Os valores não foram impressos nem lidos para logs.

| Variável | Estado observado | Necessidade |
|---|---|---|
| `PORT` | AUSENTE | Local: opcional, padrão 3000 |
| `INTEGRAL_ONE_DATA_DIR` | AUSENTE | Local: opcional, padrão `./data` |
| `SUPABASE_URL` | AUSENTE | Homologação/produção |
| `SUPABASE_ANON_KEY` | AUSENTE | Homologação/produção |
| `SUPABASE_SERVICE_ROLE_KEY` | AUSENTE | Apenas backend/migrations controladas; nunca frontend |
| `DATABASE_URL` | AUSENTE | Homologação/produção PostgreSQL |
| `EMAIL_PROVIDER` | AUSENTE | Recuperação real por e-mail |
| `EMAIL_FROM` | AUSENTE | Recuperação real por e-mail |
| `EMAIL_API_KEY` | AUSENTE | Recuperação real por e-mail |

## Ferramentas

`docker`, `docker-compose`, `psql`, `pg_isready` e `supabase` não estão disponíveis no PATH observado.

## Comandos reproduzíveis

```powershell
npm run env:check
npm run migrate
npm test
npm run typecheck
npm run lint
npm run build
```

`npm run env:check` informa somente presença/ausência. Nunca imprime valores.

## Ação necessária

Fornecer um ambiente PostgreSQL/Supabase de homologação e um provedor de e-mail já autorizado. Depois, criar `.env.local` fora do Git, preencher as variáveis pelo mecanismo seguro do ambiente e repetir as validações.

## Fase 2B — diagnóstico de acesso

- Sessão autenticada no Supabase pelo navegador: NÃO CONFIRMADA.
- Projeto V2 identificado: NÃO CONFIRMADO.
- `DATABASE_URL`/credenciais disponíveis: AUSENTES.
- Docker, `psql`, `pg_isready` e Supabase CLI: AUSENTES.
- Nenhum projeto remoto foi criado ou alterado.
