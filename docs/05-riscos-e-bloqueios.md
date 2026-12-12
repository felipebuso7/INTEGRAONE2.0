# Integral One — Riscos e bloqueios

| ID | Risco/bloqueio | Evidência | Impacto | Prioridade | Mitigação |
|---|---|---|---|---|---|
| R-001 | Não existe aplicação executável na raiz | Apenas `ESCOPO/` foi encontrado | Impossibilita validar qualquer fluxo | P0 | Definir repositório e criar esqueleto mínimo |
| R-002 | Stack e provedor não definidos | Nenhum manifesto/configuração | Bloqueia build, ambiente e arquitetura concreta | P0 | Registrar decisão arquitetural antes da Fase 1 |
| R-003 | Banco, migrations e RLS ausentes | Nenhum schema/migration | Impossibilita provar persistência e isolamento | P0 | Criar schema versionado e testes de acesso cruzado |
| R-004 | Não há autenticação ou sessão observável | Nenhum código de auth | Bloqueia segurança básica | P0 | Implementar cadastro, login, logout, recuperação e sessão |
| R-005 | Não há testes nem CI | Nenhuma configuração encontrada | Regressões não detectáveis | P1 | Criar pirâmide unitária/integrada/E2E e pipeline |
| R-006 | Contratos técnicos ainda não foram escolhidos | Documentos são requisitos, não API executável | Integrações podem divergir | P1 | Versionar contratos de domínio/API |
| R-007 | Escopo grande para um único ciclo | Muitos domínios no produto alvo | Risco de implementação superficial | P1 | Seguir fases e critérios de parada |
| R-008 | Possível divergência entre documentos | Visão de produto e segurança têm ordens/fases diferentes | Ambiguidade de execução | P1 | Registrar decisão sobre baseline e resolver conflitos |

## Bloqueio objetivo

A Fase 1 não deve começar como implementação de módulo de negócio enquanto não houver repositório executável, stack, ambiente, banco e estratégia de autenticação definidos. Não há evidência de produção, credenciais ou dados reais; portanto nenhuma alteração externa foi feita.
