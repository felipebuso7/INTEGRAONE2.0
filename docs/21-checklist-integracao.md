# Integral One V2 — Checklist de Integração Supabase

## Aprovado nesta execução

- [x] Projeto Supabase correto identificado.
- [x] Ambiente e região registrados.
- [x] Migrations PostgreSQL executadas.
- [x] Tabelas, políticas, índices e constraints verificados.
- [x] Nenhum secret gravado no repositório.
- [x] Auditoria confirmou ausência de URLs/imports do sistema antigo no código inspecionado.

## Pendente

- [ ] Configurar `SUPABASE_ANON_KEY` em ambiente seguro.
- [ ] Configurar `DATABASE_URL`/`DIRECT_URL` em ambiente seguro, se o backend usar conexão direta.
- [ ] Integrar o backend ao Supabase real.
- [ ] Criar usuários de teste pelo fluxo de autenticação.
- [ ] Validar cadastro, login, logout e sessão persistente contra o Supabase.
- [ ] Validar RLS com dois tenants e duas sessões autenticadas.
- [ ] Persistir e consultar lead/atividade através da aplicação.
- [ ] Executar E2E real no navegador.

## Bloqueio técnico atual

O servidor em `src/server.js` usa autenticação, sessão, organizações e auditoria em SQLite (`src/db.js`). O módulo `src/crm/postgres-repository.js` usa PostgreSQL somente para o CRM quando `DATABASE_URL` está configurada, mas não fornece Supabase Auth nem substitui a fundação. Portanto, um teste pelo navegador neste estado validaria o SQLite local e não a integração solicitada.

## Regra de aprovação

O item só deve ser marcado como aprovado após evidência observada no banco e na aplicação. A presença de tabelas ou políticas no SQL Editor não comprova, sozinha, isolamento funcional ponta a ponta.
