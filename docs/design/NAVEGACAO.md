# Navegação global — evidência e implementação

## Resultado

Foi adicionada uma camada de navegação global sobre o shell existente, sem substituir autenticação, rotas, Supabase, permissões ou endpoints.

- `Ctrl/Cmd+K`: abre a paleta.
- Busca global: consulta páginas, ações autorizadas visíveis e registros reais dos endpoints existentes.
- Resultados agrupados em páginas, ações, registros e recentes.
- Setas, Enter e Esc funcionam na paleta.
- `g` depois de `l`, `c` ou `a`: Leads, Clientes ou Agenda.
- `n`: ação de criação no contexto atual quando há ação existente.
- `/`: foco na busca global.
- `?`: janela de ajuda.
- Favoritos: estrela na navegação, persistida no armazenamento local do navegador.
- Breadcrumb e voltar: contexto salvo em `sessionStorage`, com URL preservada para links profundos.

## Arquivos alterados

- `src/global-navigation.js`: tokens visuais da camada, paleta, busca, resultados, favoritos, recentes, breadcrumbs e atalhos.
- `src/server.js`: montagem da camada no shell, normalização dos rótulos em português e ajuste responsivo do topo.
- `scripts/measure-navigation.mjs`: medição Playwright antes/depois, sem criar dados.
- `scripts/capture-navigation.mjs`: capturas, overflow, alvos de toque, axe e console.
- `docs/design/TAREFAS.md`: dez tarefas por papel, com disponibilidade observada.

## Evidências

- Desktop: [paleta 1440px](/C:/Users/felipe.buso_tothetop/Desktop/Codex/INTEGRAONE_V2/docs/design/final/navigation/palette-1440.png)
- Mobile: [paleta 390px](/C:/Users/felipe.buso_tothetop/Desktop/Codex/INTEGRAONE_V2/docs/design/final/navigation/palette-mobile-390.png)
- Resultado axe/overflow: [result.json](/C:/Users/felipe.buso_tothetop/Desktop/Codex/INTEGRAONE_V2/docs/design/final/navigation/result.json)
- Medição: [measurements.json](/C:/Users/felipe.buso_tothetop/Desktop/Codex/INTEGRAONE_V2/docs/design/final/navigation/measurements.json)

Na captura final: `horizontal=false` em 1440 e 390px; nenhuma violação crítica ou séria no escopo da navegação depois da correção. Permaneceu uma violação moderada de landmarks duplicados no shell legado. O papel técnico não ficou visível no texto renderizado.

## Antes/depois

| Acesso | Antes | Depois |
|---|---:|---:|
| Página já visível no menu | 1 clique | 1 seleção via paleta/atalho |
| Criação disponível | 2 cliques | 1 seleção de ação |
| Busca de registro | fluxo contextual | busca global por termo, com resultado real quando retornado pela API |
| Voltar do contexto | dependente da tela | breadcrumb com retorno à URL anterior |
| Agenda | menu lateral | menu, paleta, `g+a` e URL profunda por período |

## Validação executada

- Parser do script global: aprovado.
- `node scripts/capture-navigation.mjs`: aprovado para comando, `g+l`, overflow e capturas; registrou um 401 transitório e um 503 remoto do módulo Agenda.
- `node scripts/measure-navigation.mjs`: executado em sessão autenticada real; resultados salvos em `measurements.json`.
- `npm run typecheck`: aprovado.
- `npm run lint`: aprovado.
- `npm run build`: aprovado.

## Pendências reais

1. O ambiente remoto ainda não possui `calendar_agendas`; a aplicação registra 503/404 ao carregar agendas. Isso é bloqueio de migration/ambiente, não foi mascarado pela navegação.
2. O usuário disponível representa uma sessão administrativa de E2E; não há evidência independente para Comercial, Financeiro, Consultor, Auditor, Gestor de Projetos e Cliente nesta execução.
3. Ações que dependem de um registro aberto (editar, anexar, concluir) não foram inventadas como comandos globais; precisam ser conectadas quando o detalhe real oferecer a ação.
4. O shell legado ainda produz um aviso moderado de landmark duplicado e um 401 transitório de sessão inicial; ambos devem ser corrigidos antes da homologação final.
