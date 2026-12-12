# PMO 04 — Backlog priorizado

**Data:** 2026-11-20  
**Método:** prioridade combina risco de segurança, bloqueio de uso, valor de jornada e dependências. Esforço é relativo (P/M/G).

| Pri | Item | Impacto | Urgência | Esforço | Dependências | Critério de saída |
|---|---|---:|---:|---:|---|---|
| P0 | Aplicar migrations 029–058 na homologação correta | 5 | 5 | G | acesso PostgreSQL/SQL Editor | histórico de migration + schema/policies confirmados |
| P0 | Criar usuários independentes por perfil e dois tenants | 5 | 5 | M | admin de Auth/fixtures | A/B bilateral passa sem mesmo org/user |
| P0 | Validar RLS e Storage com sessões reais | 5 | 5 | G | migrations, identidades | leitura/escrita cruzada bloqueada; upload/download escopados |
| P0 | Fechar jornada Lead → Cliente → Contrato | 5 | 5 | M | 029/032/041/052/054 | reload e relacionamento persistidos |
| P0 | Fechar Norma → Implantação → evidência → progresso | 5 | 5 | G | 043/054/055/056 | cliente, consultor e admin completam sem recadastro |
| P0 | Fechar Medição → BM → PDF | 5 | 5 | G | 040/049/051 | totais backend e PDF conferidos |
| P0 | Corrigir função remota de auditoria | 4 | 5 | M | migration 046 | projetos/ações não falham com 400 |
| P1 | Homologar Agenda por perfil/rito | 4 | 4 | M | 036/057/058, perfis | views, escopo, histórico e conclusão passam |
| P1 | Homologar Portal do cliente | 5 | 4 | G | 024/051/055, Storage | cliente só vê próprio escopo |
| P1 | Homologar Treinamento e Alocação | 4 | 4 | G | 044–051 | fechamento operacional e BM passam |
| P1 | Completar estados de erro/retry observáveis | 3 | 4 | M | todas APIs | erro humano + retry sem sucesso falso |
| P1 | Regressão visual/autorização por rota | 3 | 3 | M | ambiente autenticado | screenshots e axe sem críticos/sérios |
| P2 | Dashboard orientado a pendências | 3 | 3 | M | dados homologados | cada métrica abre lista filtrada |
| P2 | Centro de notificações e próximos passos | 3 | 3 | M | eventos/histórico | alertas persistidos e lidos |
| P2 | Relatórios executivos e previsto x realizado | 3 | 2 | M | medições, tarefas | filtros, período e origem de dado claros |
| P3 | Integração fiscal/Mega/Harpix | 4 | 2 | G | contrato de integração | escopo técnico e homologação externa |
| P3 | Automação de documentos e aprovações digitais | 3 | 2 | G | GED/Portal | regra auditável, sem fachada |
| P4 | Inteligência preditiva/recomendação | 2 | 1 | G | histórico suficiente, governança | experimento com métrica e revisão humana |

## Itens a não fazer agora

- novo redesign amplo da interface;
- novos módulos fora da jornada principal;
- IA sem dados, regra, métrica e revisão;
- integração fiscal antes de contrato e ambiente de homologação;
- telas demonstrativas sem endpoint/persistência;
- relaxar RLS ou alterar testes para ficar verde.

