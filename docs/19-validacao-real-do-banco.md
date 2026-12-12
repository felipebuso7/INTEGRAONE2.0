# Integral One V2 — Validação real do banco

## Resultado

`PARCIAL`.

O projeto remoto correto foi confirmado e as migrations foram aplicadas. A consulta estrutural foi executada no banco real. Ainda não foi validada a aplicação ponta a ponta contra o Supabase.

## Critérios não executados

- conexão da aplicação local usando credenciais seguras;
- criação de usuário e organização no banco remoto;
- criação de Tenant A e Tenant B;
- lead persistido pelo backend da aplicação;
- leitura cruzada bloqueada por RLS usando duas sessões autenticadas;
- persistência após reinício e novo login.

## Causa objetiva

`PENDÊNCIA OBJETIVA — falta configurar o cliente/backend com credenciais seguras e executar o fluxo autenticado de dois tenants.`

O projeto Supabase está confirmado, mas nenhuma chave foi exposta ou gravada. O servidor atual ainda usa a fundação SQLite e o repositório PostgreSQL/CRM está apenas preparado para conexão.

## Próximo procedimento

Após autenticação do proprietário e confirmação do projeto V2, executar as migrations preparadas, consultar o schema, testar RLS com dois tenants e registrar evidências sem secrets.
