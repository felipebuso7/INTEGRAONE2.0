# QA visual e regressão de interface

Data: 2026-11-19  
Ambiente: `http://localhost:3001`  
Credencial: identidade E2E local já configurada; nenhuma credencial foi gravada no repositório.

## Resultado executivo

A matriz automatizada passou para as cinco superfícies navegáveis: Dashboard, Leads, Clientes, Contratos e Serviços em execução. Foram geradas 30 capturas em `docs/design/qa-visual/after/`, seis por tela. O axe-core não encontrou violações críticas ou sérias nessas capturas, e o teste mobile de alvos de toque passou.

O baseline anterior em `docs/design/before/` não estava disponível; portanto, não foi criado um “antes” artificial.

## Matriz de execução

| Tela | 1920×1080 | 1440×900 | 1366×768 | 1024×768 | 768×1024 | 390×844 |
|---|---:|---:|---:|---:|---:|---:|
| Dashboard | OK | OK | OK | OK | OK | OK |
| Leads | OK | OK | OK | OK | OK | OK |
| Clientes | OK | OK | OK | OK | OK | OK |
| Contratos | OK | OK | OK | OK | OK | OK |
| Serviços em execução | OK | OK | OK | OK | OK | OK |
| LPU e serviços | não navegável | não navegável | não navegável | não navegável | não navegável | não navegável |
| Serviços contratados | não navegável | não navegável | não navegável | não navegável | não navegável | não navegável |

Evidência: `docs/design/qa-visual/after/<tela>-<largura>x<altura>.png`.

## Defeitos encontrados e corrigidos

1. **JavaScript aparecendo como texto na página — crítico visual.** A montagem HTML fazia `replace('</body>', ...)`, mas o texto `</body>` também aparecia dentro de uma expressão regular do JavaScript injetado. O documento era encerrado no meio do script. A montagem agora usa o fechamento real quando presente e uma composição segura quando a página-base não possui `</body>`. Arquivo: `src/server.js`.

2. **Calendário lateral sem região focável — sério de acessibilidade.** O wrapper criado em tempo de execução não recebia semântica de região nem rótulo. O runtime agora aplica `tabIndex=0`, `role=region` e `aria-label="Calendário mensal"`. Arquivo: `src/server.js`.

3. **Navegação com nomes acessíveis inconsistentes.** Ícones e rótulos antigos geravam nomes como `calendar_monthAgenda` ou `Dashboard` para o texto visível “Minha conta”. A normalização centralizada passou a definir rótulo acessível e texto visível coerentes, incluindo Normas. Arquivo: `src/server.js`.

4. **Clientes ausente após a reorganização do shell.** A tela e o botão não eram reinseridos na composição final da página-base. A ponte de runtime passou a ser anexada de forma garantida; Clientes voltou a aparecer e carregar sua tela. Arquivo: `src/server.js`.

5. **Drawer de Leads potencialmente focável quando fechado.** O drawer agora usa `inert` enquanto fechado e remove o estado ao abrir. Arquivo: `src/components/ui/phase2.js`.

## Defeitos ainda abertos

- **LPU e Serviços contratados não possuem superfície navegável comprovada no ambiente atual.** Após autenticação, não existe botão `data-section="lpu"` nem `#catalogWorkspace` no DOM da rota raiz. Não há screenshots de aprovação dessas duas telas e elas não foram contadas como aprovadas. A correção depende de reconciliar a composição da página de catálogo e sua ponte de navegação com o backend remoto.
- **Dashboard e Clientes permanecem em carregamento no cenário testado.** A rede registrou `401` em `/api/auth/session` e `/api/crm/customers?status=active`; não houve erro de JavaScript. Isso é uma pendência funcional/configuração de sessão, não foi mascarada como estado vazio.
- **Serviços em execução ainda exibe rótulos técnicos em alguns campos** (`Model Code`, `Customer Id`, `Contract Id`, `Service Id`, `Project Id`) e precisa de uma rodada funcional de microcopy/formulário fora desta correção visual.
- **Baseline “antes” não localizado.** A comparação antes/depois histórica não pôde ser feita.

## Testes executados

- `npx playwright test tests/e2e/visual-regression-mvp.spec.mjs --reporter=line`: **2/2 testes aprovados**.
  - 30 screenshots geradas nas seis dimensões.
  - axe-core sem violações críticas/sérias nas superfícies testadas.
  - verificação de overflow horizontal visível aprovada.
  - verificação mobile de alvos de toque aprovada.
- `npm run lint`: aprovado, 44 arquivos.
- `npm run typecheck`: aprovado, 72 arquivos.
- `npm run build`: aprovado.
- `npm test`: **87/88 aprovados**. A única falha é a já conhecida validação de isolamento da Fase 6C: Tenant A e Tenant B continuam usando o mesmo `organization_id` (`tests/phase-6c-independent.test.mjs:57`). Isso é uma falha de fixture/ambiente, não foi alterado no teste.
- Console: sem `pageerror`/erro de hidratação no fluxo autenticado; a rede ainda registra os `401` acima.

## Arquivo de teste adicionado

- `tests/e2e/visual-regression-mvp.spec.mjs`

O teste protege a matriz de viewport, screenshots, axe, overflow e tamanho mínimo dos itens da navegação mobile.
