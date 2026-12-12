# Procedimento de migrations

1. Confirmar URL, project ref e ambiente.
2. Confirmar `DATABASE_URL` PostgreSQL privilegiada e segura.
3. Executar `npm run db:status`.
4. Resolver divergência de checksum sem editar migration histórica.
5. Executar `npm run db:apply` apenas para migrations sem confirmação no histórico.
6. Executar `npm run db:verify`.
7. Confirmar tabelas, colunas, FKs, índices, constraints, RLS, policies, funções e triggers.
8. Confirmar Storage privado e download autorizado/negado.
9. Registrar evidências e checksum.

Sem `DATABASE_URL`, o pipeline deve permanecer bloqueado; REST anônimo não é prova de aplicação, RLS ou integridade.
