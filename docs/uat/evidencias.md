# UAT — Evidências técnicas

Data: 2026-11-30

## Evidências aprovadas

- `npm run lint`: aprovado — 70 arquivos.
- `npm run typecheck`: aprovado — 101 arquivos.
- `npm run build`: aprovado.
- `npm test`: aprovado — 131 testes, 131 passados, 0 falhas.
- `geometric-audit.spec.mjs --trace=off`: aprovado nos viewports 1440, 1024 e 390; sem overflow; controles de 44px; espaçamento de navegação de 8px.
- `ui-components-audit.spec.mjs --trace=off`: aprovado.
- `standards-implementations.spec.mjs`: concluído no lote crítico sem falha reportada.

## Evidências reprovadas

- `agenda-real.spec.mjs`: HTTP 400 por coluna remota `calendar_events.periodicity` ausente.
- `documents-real.spec.mjs`: fixture sem contrato disponível para o cliente usado.
- `measurements-real.spec.mjs`: tentativa de trocar Tenant B para Tenant A recebeu 403, o que é comportamento esperado de isolamento, mas contradiz a expectativa atual do teste.

## Limitações

`npm run db:verify` não confirmou o banco remoto porque `DATABASE_URL` não está configurada. `npm run db:doctor` confirmou que o projeto configurado não está entre os projetos acessíveis pela sessão autenticada do Supabase CLI. Portanto, RLS, Storage, constraints e migrations remotas não podem ser classificados como homologados.
