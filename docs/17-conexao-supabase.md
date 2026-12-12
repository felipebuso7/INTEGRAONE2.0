# Integral One V2 — Conexão Supabase

## Estado

`PARCIAL — projeto identificado e migrations aplicadas; aplicação local e fluxos autenticados ainda não validados contra o projeto.`

## Verificação realizada

- Projeto: `IntegraOne`.
- Project Reference: `ovqjsrtjfonacmegjpzp`.
- URL: `https://ovqjsrtjfonacmegjpzp.supabase.co`.
- Ambiente: `main Production`.
- Região: `East US (North Virginia) / us-east-1`.
- Estado observado: `Healthy`.
- A sessão autenticada do proprietário foi observada no navegador.
- Nenhuma chave secreta foi copiada, exibida ou gravada no repositório.

## Ação necessária

- Configurar as chaves públicas/seguras no ambiente local sem comitá-las.
- Integrar o backend ao cliente Supabase/PostgreSQL real; o servidor atual ainda não usa o projeto remoto para a fundação SQLite.
- Executar testes autenticados com dois tenants e confirmar RLS por sessões reais.
- Não tratar a URL pública como evidência de que a aplicação está conectada.

## Segurança

Nenhum secret foi gravado, exibido ou comitado. `.env.local` continua inexistente.
