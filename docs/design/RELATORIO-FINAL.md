# Relatório final — validação da remodelagem

Data da execução: 18/11/2026.

## Decisão

**REMODELAGEM NÃO APROVADA para encerramento integral.**

A camada visual validada passou nos quatro tamanhos testados, mas o produto ainda não atende ao critério de encerramento porque a suíte E2E real terminou com 4/12 aprovados e há estilos legados com valores literais fora do bloco de tokens. Não foi mascarada nenhuma falha nem alterada regra de segurança.

## Comparativo antes/depois

| Tela | Antes | Depois | Evidência |
|---|---|---|---|
| Login | Composição e recuperação misturadas | Composição dividida, formulário único, recuperação separada, loading/erro e foco | `docs/design/final/login-1440.png`, `login-1024.png`, `login-390.png` |
| Shell | Grupos duplicados, header técnico e overflow em tablet | Sidebar única, header com papel traduzido, drawer mobile, conteúdo com largura corrigida | `docs/design/final/account-1440.png`, `account-768.png`, `account-390.png` |
| Dashboard/Central | Cards genéricos e skeleton travado | Dados reais, próxima ação, estados vazios e skeleton | `docs/design/final/account-*.png` |
| Leads | Formulário ocupava a tela | Lista principal, busca, filtros, tabela, paginação e drawer | `docs/design/final/leads-*.png` |
| Clientes/Contratos/LPU/Serviços | Markup legado e padrões inconsistentes | Normalização compartilhada de campos, cards, tabelas, estados e responsividade | `docs/design/final/customers-*.png`, `contracts-*.png`, `lpu-*.png`, `serviceOperations-*.png` |
| Operação/Administração | Larguras e controles herdados | Containers responsivos, labels ausentes adicionados, alvos mínimos e tabelas roláveis localmente | `docs/design/final/projects-*.png`, `agenda-*.png`, `members-*.png` |

## Auditoria original

| Problema da `AUDITORIA.md` | Status | Evidência |
|---|---|---|
| Login com composição desequilibrada | Corrigido | Screenshots de login; sem overflow nos 4 viewports |
| Recuperação sempre exposta | Corrigido | Estado inicial sem `passwordResetView` visível; fluxo separado |
| Loading/erro/foco do login | Corrigido | fluxo real no script de autenticação e foco verificado |
| Header com papel técnico | Corrigido visualmente | Papel traduzido no shell |
| Menu redundante/duplicado | Corrigido visualmente | sidebar gerada por grupos únicos |
| Sidebar mobile quebrada | Corrigido | teste de abertura do drawer mobile e screenshots 768/390 |
| Leads sem lista | Corrigido | `leads-1440.png` e drawer real |
| Leads sem filtros/paginação/estados | Corrigido | DOM e screenshots; `validation.json` |
| Formulário de Leads sem labels/máscaras | Corrigido | drawer com labels, máscara, moeda e erros inline |
| Minha conta com skeleton travado | Corrigido visualmente | Central operacional com timeout/retry e dados reais |
| Clientes/Contratos/Catálogo sem padrão comum | Parcialmente corrigido | normalização compartilhada; migração funcional completa ainda não comprovada |
| Tokens fragmentados e literais legados | Não corrigido integralmente | busca encontrou 319 literais hex fora dos tokens |
| Estados inconsistentes entre módulos | Parcialmente corrigido | camada global aplicada; alguns fluxos ainda dependem de markup legado |

## Validação visual, teclado e acessibilidade

Script executado: `node --env-file-if-exists=.env.e2e.local scripts/final-ui-validation.mjs`.

- 84 screenshots gerados em `docs/design/final/` para 1440, 1024, 768 e 390 px.
- Overflow horizontal, clipping, alvos mínimos, campos sem label, controles sem nome e imagens sem `alt`: 0 falhas após correção.
- Navegação por teclado: 26 focos observados por viewport; 0 foco sem estilo e 0 foco fora da viewport.
- Sidebar mobile: abertura verificada em 768 e 390 px.
- Contraste equivalente medido por DOM: 0 amostras abaixo de 4,5:1 no conjunto validado.
- Não foi instalado `axe-core`; foi usado verificador equivalente local de nomes, labels, foco, contraste e geometria. Uma execução literal do axe-core ainda é recomendada antes da homologação.

## Heurísticas de Nielsen — nota conservadora

Notas baseadas nas telas capturadas e no comportamento observado; 0–5.

| Tela | Visibilidade | Correspondência | Controle | Consistência | Prevenção | Reconhecimento | Flexibilidade | Minimalismo | Recuperação | Ajuda | Média |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Login | 5 | 5 | 5 | 4 | 5 | 5 | 4 | 5 | 5 | 4 | 4,7 |
| Dashboard | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3,8 |
| Leads | 5 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 5 | 4 | 4,4 |
| Clientes | 4 | 4 | 4 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3,5 |
| Contratos | 4 | 4 | 3 | 3 | 3 | 4 | 3 | 3 | 3 | 3 | 3,3 |
| Catálogo/Serviços | 4 | 4 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3,4 |
| Projetos/Tarefas | 4 | 4 | 4 | 3 | 3 | 4 | 3 | 3 | 4 | 3 | 3,5 |
| Agenda | 4 | 4 | 4 | 3 | 3 | 4 | 3 | 3 | 4 | 3 | 3,5 |
| GED/Portal | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3 | 4 | 3 | 3,6 |
| Administração | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3 | 4 | 3 | 3,6 |

Os itens abaixo de 4 permanecem porque a padronização visual foi aplicada por normalização, mas a migração estrutural completa para componentes `Field`, `Table`, `PageHeader` e drawers ainda não foi concluída em todos os módulos.

## Qualidade de código

- `npm run lint`: aprovado.
- `npm run typecheck`: aprovado.
- `npm run build`: aprovado.
- `npm test`: 82 aprovados, 0 falhos, 0 ignorados.
- `npm run test:e2e`: 4 aprovados, 8 falhos.
- Literais hex encontrados fora do bloco de tokens: 319. A maior parte está em `src/server.js`, `src/design-system.js` e estilos históricos; isso impede declarar a checklist de tokens 100% aprovada.

## Pendências críticas restantes

1. **E2E de isolamento/fluxos:** seis fluxos esperam `200` ao selecionar, no usuário B, a organização do contexto A; o backend responde `403`. O `403` é compatível com isolamento, mas o fixture/teste precisa preparar dois tenants permitidos sem relaxar a autorização.
2. **E2E administrativo:** seletor procura texto visual `Integral One`, mas o logo usa texto acessível oculto; substituir o seletor por nome acessível/alt ou seletor semântico.
3. **E2E de cadastro público:** ainda espera o heading legado `Acesso` e `#passwordReset`; atualizar o contrato do teste para a tela atual de login/recuperação separada.
4. **Tokens:** remover estilos históricos duplicados e substituir literais por tokens. Não é seguro fazer uma substituição cega sem revisar cada contexto de contraste.
5. **Componentização:** Clientes, Contratos, Catálogo, Serviços, Operação e Administração ainda precisam de migração estrutural completa para os componentes reutilizáveis, não apenas normalização visual.

## Guia para nova tela

1. Criar uma seção autorizada em `src/server.js` usando rota/endpoint existente.
2. Usar `PageHeader` com título, descrição e uma ação primária.
3. Listar registros reais em tabela dentro de contêiner rolável local.
4. Implementar busca/filtros e paginação conforme o contrato do endpoint.
5. Usar `Field` para todos os inputs, com label, ajuda e erro próximo.
6. Usar tokens `--io-*`; não inserir hex, fonte ou espaçamento literal.
7. Implementar loading, vazio, erro e sucesso após resposta do backend.
8. Garantir foco, `aria-label`, `44px` de alvo e `Escape` para fechar overlays.
9. Capturar 1440/1024/768/390 e executar `final-ui-validation.mjs`.
10. Executar lint, typecheck, build, testes unitários e E2E antes de considerar a tela pronta.

## Arquivos principais desta execução

- `src/components/ui/phase1.js`
- `src/components/ui/phase2.js`
- `src/server.js`
- `scripts/final-ui-validation.mjs`
- `docs/design/final/validation.json`
