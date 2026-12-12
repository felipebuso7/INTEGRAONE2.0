# Checklist de publicação — Vercel e homologação

## Estado atual

- Build local: aprovado.
- Lint: aprovado.
- Typecheck: aprovado.
- Testes locais: aprovados na última execução.
- `npm audit --omit=dev`: 0 vulnerabilidades.
- Não existe `vercel.json`, adapter serverless, função `api/` ou destino Vercel configurado.
- O runtime atual é `src/server.js`, um servidor HTTP Node com `listen`; ele não é uma configuração Vercel pronta.
- Supabase remoto, migrations, RLS e Storage ainda não estão confirmados.

## Antes do preview

- [ ] Confirmar projeto Supabase e ambiente de homologação.
- [ ] Confirmar domínio/URL pública de preview.
- [ ] Definir adapter de execução compatível com Vercel ou destino Node equivalente.
- [ ] Configurar `SUPABASE_URL`, `SUPABASE_PROJECT_REF`, `SUPABASE_ANON_KEY` e `AUTH_REDIRECT_URL` no ambiente de preview.
- [ ] Não configurar `SERVICE_ROLE_KEY` no cliente; se necessário no servidor, mantê-la somente em segredo de servidor após revisão.
- [ ] Confirmar CORS, callback do Supabase Auth e cookies HTTPS.
- [ ] Aplicar e verificar migrations via PostgreSQL.
- [ ] Confirmar bucket privado, RLS, policies e Storage.
- [ ] Criar backup e rollback documentados.
- [ ] Executar smoke tests publicados e registrar request IDs.

## Critério de aprovação

Preview só pode ser aprovado após login/logout, CRM, contrato, ISO, Agenda, GED/Portal, medição/BM e isolamento serem testados com dados persistidos no ambiente de homologação.
