# Integral One V2 — Validação Supabase e RLS

## Confirmado

- Projeto correto: `IntegraOne`.
- Project Reference: `ovqjsrtjfonacmegjpzp`.
- Ambiente observado: `main Production`.
- Estado observado: `Healthy`.
- Migrations de fundação e CRM aplicadas sem operações `DROP`.
- Estrutura observada: 8 tabelas-alvo, 20 políticas, 18 índices e 82 constraints nas consultas de verificação.

## Não confirmado

- RLS exercitado por duas sessões autenticadas reais.
- Bloqueio de leitura, alteração e exclusão entre Tenant A e Tenant B.
- Integração do backend local com o projeto remoto.
- Autenticação, sessão e logout via Supabase Auth.
- RLS exercitado por chamadas da aplicação com sessões reais.

## Motivo

As verificações estruturais no SQL Editor não substituem um teste autenticado via cliente da aplicação. Não foram criados usuários de teste nem dados artificiais para produzir uma aprovação falsa. O backend atual ainda inicializa `node:sqlite` em `src/db.js`; isso não é uma conexão com o Supabase.

## Próxima ação

Configurar as chaves no ambiente seguro, conectar o backend ao Supabase e executar o roteiro de isolamento com dois usuários e dois tenants. Registrar apenas resultados, sem tokens, senhas ou chaves.
