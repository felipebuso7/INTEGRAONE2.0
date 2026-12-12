# Checklist de variáveis

## Obrigatórias no runtime Vercel

| Variável | Preview | Production | Observação |
|---|---|---|---|
| `NODE_ENV` | `production` | `production` | Ativa validações de produção. |
| `SUPABASE_URL` | projeto de homologação | projeto de produção | URL HTTPS do projeto correspondente. |
| `SUPABASE_PROJECT_REF` | ref de homologação | ref de produção | Deve coincidir com a URL. |
| `SUPABASE_ANON_KEY` | chave pública do projeto | chave pública do projeto | Pode ser usada pelo servidor; não é service role. |
| `AUTH_REDIRECT_URL` | URL HTTPS da Preview | domínio HTTPS oficial | Sem localhost em produção. |

## Opcionais / operacionais

| Variável | Uso |
|---|---|
| `SUPABASE_REQUEST_TIMEOUT_MS` | limite das chamadas ao Supabase; não mascara erro. |
| `MAX_BODY_BYTES` | limite de payload/upload. |
| `RESEND_API_KEY` e `RESEND_FROM` | envio real de e-mail; sem elas o sistema apenas prepara o envio. |
| `DATABASE_URL` e `DATABASE_SSL` | somente scripts administrativos de migrations; não colocar no cliente. |

## Nunca configurar no frontend

`DATABASE_URL`, `SERVICE_ROLE_KEY`, tokens de administração, senhas de banco e credenciais E2E. O projeto atual não referencia `SERVICE_ROLE_KEY` no código cliente.
