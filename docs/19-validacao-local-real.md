# Integral One V2 — Validação local real

## Resultado atual

Não executada. O bloqueio é local e objetivo: não há Docker/PostgreSQL/psql acessível. A instalação oficial do Docker Desktop foi tentada, mas exigiu permissão administrativa.

## Não confirmado

- conexão PostgreSQL real;
- migrations aplicadas;
- persistência após reinício;
- RLS/isolamento entre tenants no PostgreSQL;
- leads e atividades persistidos;
- E2E CRM no navegador.

## Procedimento futuro

Após disponibilizar PostgreSQL, executar `npm run db:local:up`, healthcheck, migrations e a suíte completa. Criar dados apenas durante o teste real, consultar o banco, reiniciar a aplicação e repetir as consultas. Registrar evidências sem senhas/tokens.

## Regra de parada

Enquanto o PostgreSQL não estiver acessível, não expor CRM como funcional e não usar SQLite, memória ou mock para substituir a persistência.
