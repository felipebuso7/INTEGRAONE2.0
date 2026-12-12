# Checklist de preparação para produção

Data da verificação: 2026-11-28  
Escopo: preparação técnica local; nenhum deploy foi executado.

## Pronto ou verificado no código local

- [x] `.gitignore` exclui `.env`, `.env.local`, `.env.*.local`, artefatos de build e SQLite.
- [x] Não foi encontrado uso de `service_role` ou chave administrativa no código pesquisado.
- [x] Cookies de autenticação usam `HttpOnly`, `SameSite=Lax`, `Path=/` e `Secure` em produção.
- [x] Sessão, tenant, escopo e permissões possuem validações no servidor nas rotas protegidas existentes.
- [x] `assertProductionConfig` impede inicialização em produção sem URL/anon key do Supabase e redirect HTTPS oficial.
- [x] Cabeçalhos de segurança adicionados: CSP não foi introduzida, mas há `nosniff`, `SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP e HSTS em produção.
- [x] Respostas JSON e páginas autenticadas usam `Cache-Control: no-store`.
- [x] Payloads JSON possuem limite configurável (`MAX_BODY_BYTES`, padrão 10 MiB) e JSON inválido/estourado retorna erro controlado.
- [x] Logs de falha do servidor não registram mensagem, caminho ou método potencialmente sensíveis; retornos usam `requestId`.
- [x] Cookies malformados não interrompem a requisição.
- [x] Páginas autenticadas e portal recebem `noindex,nofollow,noarchive`.
- [x] `npm run lint` passou.
- [x] `npm run typecheck` passou.
- [x] `npm run build` passou.
- [x] `npm test` passou: 118 aprovados, 0 falhas, 0 ignorados.
- [x] `npm audit --omit=dev` não reportou vulnerabilidades de produção.
- [x] `npm run env:check` passou contra o endpoint configurado do Supabase, sem imprimir segredos.

## Não aprovado / exige decisão ou acesso externo

- [ ] Confirmar domínio oficial, DNS, certificado TLS/HTTPS e plataforma de hospedagem.
- [ ] Definir `NODE_ENV=production`, `HOST`, `PORT`, `AUTH_REDIRECT_URL` HTTPS e `MAX_BODY_BYTES` no ambiente de produção.
- [ ] Confirmar o projeto Supabase de produção e fornecer, no ambiente seguro, somente as credenciais necessárias.
- [ ] Disponibilizar `DATABASE_URL` ou acesso equivalente para validar schema, constraints, índices, RLS e policies remotamente. O runtime REST não é prova suficiente dessa validação.
- [ ] Resolver a divergência de checksum da migration 061 e confirmar 062–065 no banco remoto; a verificação local anterior classificou 061 como divergente e 062–065 como não verificáveis.
- [ ] Confirmar buckets privados, policies de Storage, URLs assinadas e expiração no projeto remoto.
- [ ] Definir allowlist de CORS caso frontend e API sejam hospedados em origens diferentes. Hoje não há CORS permissivo configurado; o padrão é same-origin.
- [ ] Configurar provedor de e-mail, remetente/domínio autenticado e `RESEND_API_KEY` se o envio sair da prévia.
- [ ] Definir observabilidade, retenção de logs, alertas, backups e teste de restauração.
- [ ] Decidir se a atualização de desenvolvimento de `@axe-core/playwright` de 4.14.0 para 4.14.1 será feita antes da homologação.

## Riscos e pendências de validação

- A confirmação remota de migrations, RLS, Storage e integridade relacional não foi possível sem `DATABASE_URL`/CLI/psql disponíveis; não classificar como aprovado.
- A suíte E2E de rotas apresentou instabilidade pré-existente em uma varredura longa e o cenário desktop de regressão visual falhou intermitentemente após login. Reexecutar após o ambiente remoto e a inicialização estarem estabilizados.
- Não houve deploy, smoke test pós-deploy, teste real de domínio, HTTPS, CORS externo ou restauração de backup.
- `npm audit --omit=dev` cobre dependências de produção; a auditoria completa de desenvolvimento deve ser revisada separadamente.

## Ordem objetiva antes do go-live

1. Decidir domínio, hospedagem e estratégia de HTTPS.
2. Configurar ambiente de produção sem versionar segredos.
3. Confirmar Supabase de produção e acesso seguro ao Postgres/CLI.
4. Corrigir/confirmar o histórico e aplicar as migrations pendentes de forma verificável.
5. Validar RLS, policies, Storage e isolamento com dois tenants.
6. Reexecutar testes E2E críticos e corrigir instabilidades.
7. Fazer revisão de dependências e configurar observabilidade/backups.
8. Somente então executar um deploy controlado e smoke test pós-publicação.
