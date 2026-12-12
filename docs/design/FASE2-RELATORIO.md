# Fase 2 — aplicação do Design System

## Entregue

- Leads passou a ser uma tela de lista: cabeçalho, busca, filtros, tabela real, badges, valores formatados, follow-up, ações, loading/vazio/erro e drawer de criação/edição.
- O drawer de Leads foi organizado por seções, com labels visíveis, validação inline em português, máscara de telefone, moeda em BRL, data/hora, cancelamento, foco e proteção contra duplo envio.
- A Central operacional/Minha conta recebeu skeleton real, timeout, retry, saudação pelo nome, papel traduzido, indicadores derivados das APIs e estado vazio útil.
- O shell reutiliza os tokens e componentes visuais da Fase 1; a navegação mantém sessão, tenant e permissões existentes.
- Não houve alteração de banco, migrations, RLS, APIs ou regras de negócio.

## Arquivos alterados

- `src/components/ui/phase1.js`
- `src/components/ui/phase2.js`
- `src/server.js`
- `scripts/phase2-visual-check.mjs`
- `scripts/capture-phase2-stable.mjs`

## Evidências visuais

Capturas estáveis em `docs/design/after-fase2/` para login, shell e Leads nos tamanhos 1440, 1024 e 390 px.

## Verificações locais

- `npm run lint` — aprovado.
- `npm run typecheck` — aprovado.
- `npm run build` — aprovado.
- `npm test` — 82 aprovados, 0 falhos, 0 ignorados.
- `npm run test:e2e` — 4 aprovados, 8 falhos.

## Pendências objetivas

1. E2E administrativo e fluxos de contrato/CRM/medição/projeto/normas falham ao tentar ativar, no contexto B, a organização do contexto A: o backend responde `403`, comportamento compatível com isolamento, mas os testes atuais esperam `200` nessa preparação. Requer alinhar fixture/critério do teste ao cenário bilateral, sem relaxar autorização.
2. O E2E administrativo ainda procura o texto visível `Integral One`, mas o shell usa logo acessível com texto visual oculto; o teste precisa usar o nome acessível da marca ou um seletor semântico estável.
3. O E2E de cadastro público ainda espera o heading legado `Acesso` e o elemento `#passwordReset`; a tela atual usa o fluxo separado de recuperação definido no Design System. Requer atualizar o teste para o contrato visual/funcional atual.
4. Clientes, contratos, catálogo e serviços ainda não foram migrados integralmente para o padrão de lista + drawer desta fase; receberam a base visual compartilhada, mas exigem uma etapa funcional específica.
5. A Central operacional agrega várias APIs reais e pode exibir skeleton por alguns segundos em ambiente remoto lento; a otimização de latência fica para a próxima etapa.

## Decisão

Fase 2 parcialmente concluída: Leads e Central operacional estão aplicados e validados visualmente; a aprovação integral da fase fica pendente até corrigir os E2E acima e aplicar o padrão completo às demais telas do escopo.
