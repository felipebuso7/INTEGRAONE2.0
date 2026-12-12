# Desbloqueio operacional — verificação atual

**Data:** 2026-12-01

## Causa raiz

Categoria primária: **credencial ausente / permissão externa**.

O código local não é o bloqueio atual. O projeto aponta para `ovqjsrtjfonacmegjpzp`, mas o CLI autenticado não tem esse projeto na sessão; os projetos visíveis são outros. `DATABASE_URL` não está configurada, portanto o runner não pode consultar ou aplicar DDL no PostgreSQL. A verificação REST limitada não prova histórico, constraints, RLS ou policies.

Também não há CLI Vercel, `vercel.json`, adapter serverless, domínio ou ambiente de preview configurado. O runtime atual é um servidor HTTP Node local.

## Corrigido automaticamente

- Reexecutada a checagem de ambiente sem exibir segredos.
- Reexecutados `db:doctor`, `db:status` e `db:verify`.
- Confirmado que o runner bloqueia aplicação sem `DATABASE_URL` e não marca migrations artificialmente.
- Confirmado inventário local de 78 migrations, sem versões duplicadas e sem operações destrutivas detectadas.
- Reexecutados lint, typecheck, build e suíte completa: 131 testes aprovados, 0 falhas.
- Confirmado `npm audit --omit=dev`: 0 vulnerabilidades.
- Documentados checklist Vercel, rollback, migrations, variáveis, smoke tests e UAT.

## Não alterado por segurança

Não foram inventadas credenciais, alterados projetos Supabase, aplicadas migrations, alteradas policies, criados usuários, publicado código ou configurado domínio. Fazer qualquer dessas ações sem confirmar o ambiente poderia apontar a aplicação para o banco errado ou alterar dados indevidos.

## Ação manual única

Configurar uma `DATABASE_URL` PostgreSQL administrativa do projeto correto **e** autenticar o CLI na conta que possui `ovqjsrtjfonacmegjpzp` (ou informar que a URL/ref configurada está errada). Depois executar, no diretório do projeto:

```powershell
npm run db:status
npm run db:apply
npm run db:verify
```

Essa ação deve ser feita no ambiente de homologação correto, nunca colando a credencial em chat ou commit.

## Teste após a ação manual

1. `db:status` deve indicar histórico PostgreSQL confiável, sem divergência de checksum.
2. `db:verify` deve confirmar 78 migrations, tabelas, constraints, RLS e policies.
3. Confirmar o bucket privado `integralone-documents`.
4. Repetir E2E com dois tenants e identidades independentes.
5. Somente depois configurar preview Vercel com variáveis próprias de homologação e executar smoke tests.

## Status atual

Localmente, o código está aprovado pelos gates automatizados. Operacionalmente, permanece bloqueado externamente até a identidade do projeto Supabase, o acesso PostgreSQL e o destino de preview serem confirmados.
