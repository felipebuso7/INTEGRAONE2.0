# Resultado do UAT — Integral One

Data: 2026-11-30

## Resultado executivo

**Reprovado para conclusão do UAT.**

Os testes locais de código, integração estática, build, responsividade e componentes passaram. O fluxo de Agenda não pode ser aprovado ponta a ponta porque o schema remoto utilizado pelo teste não contém `calendar_events.periodicity`. Também falta confirmar remotamente migrations, RLS e Storage.

## Classificação

- Aprovado tecnicamente: fundação de UI, CRM, contratos, normas, implantação, portal, treinamentos, alocações e testes unitários/integrados.
- Corrigido: asserção obsoleta do teste comercial sobre o cabeçalho do AppShell.
- Pendente por defeito/ambiente: Agenda recorrente no Supabase remoto.
- Pendente por fixture: GED documental e preparação do cenário financeiro.
- Não testado humanamente: participação independente dos sete perfis.

## Ações para fechar

1. Aplicar a migration 077 no projeto Supabase correto.
2. Reexecutar Agenda, GED, medições, Portal e o fluxo completo por dois tenants.
3. Corrigir as fixtures E2E para refletir isolamento: tentativa cruzada deve resultar em 403.
4. Executar UAT com usuários independentes e registrar aceite por perfil.
