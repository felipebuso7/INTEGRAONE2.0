# Variáveis de ambiente

## Obrigatórias por ambiente

| Variável | Desenvolvimento | Homologação | Produção |
|---|---|---|---|
| `SUPABASE_URL` | projeto local/configurado | projeto de homologação | projeto de produção |
| `SUPABASE_PROJECT_REF` | ref local | ref de homologação | ref de produção |
| `SUPABASE_ANON_KEY` | chave pública do ambiente | chave pública de homologação | chave pública de produção |
| `AUTH_REDIRECT_URL` | URL local | URL HTTPS de homologação | URL HTTPS oficial |
| `DATABASE_URL` | opcional para REST local | obrigatória para migrations/verify | obrigatória para operação de banco |
| `DATABASE_SSL` | conforme ambiente | `true` | `true` |

Segredos não devem ser versionados, impressos em logs ou incluídos no HTML/JavaScript público. `SERVICE_ROLE_KEY` não deve estar em código cliente.
