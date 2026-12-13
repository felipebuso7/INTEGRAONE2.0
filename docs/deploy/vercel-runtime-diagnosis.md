# Diagnóstico do runtime Vercel

Em 12 de dezembro de 2026, o deployment `4eqL9ExtWANeLXuEscZcWNpMsAEk` concluiu o build, mas falhou ao executar a função.

## Causa confirmada

Os logs de runtime registraram `SUPABASE_CONFIG_MISSING:SUPABASE_URL` em `src/supabase-client.js` para `/` e `/favicon.ico`. O projeto Vercel não possuía variáveis de ambiente cadastradas.

## Correção de configuração

O Preview deve receber `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `AUTH_REDIRECT_URL`. Os valores não devem ser versionados. `AUTH_REDIRECT_URL` precisa apontar para uma URL HTTPS autorizada pelo Supabase Auth.

## Evidência local

Lint, typecheck e build locais passaram. Os testes que dependem do Supabase remoto permanecem condicionados à disponibilidade do projeto remoto.
