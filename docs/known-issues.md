# Known issues

Data: 2026-11-26

## P0/P1 — bloqueios de homologação

1. Bootstrap E2E não alcança estado `ready` em cenários administrativos: timeout de 30s e `data-auth-state=bootstrap-error` observados.
2. O driver de navegador do ambiente falha em `Emulation.setFocusEmulationEnabled`, impedindo validação visual assistida.
3. A execução E2E não possui isolamento operacional suficiente do servidor local: após falha/encerramento do processo, os testes seguintes recebem `ERR_CONNECTION_REFUSED`.
4. O cenário E2E de rotas ainda reproduz uma navegação lateral vazia após autenticação; o clique em `Leads` não revela o título `Leads`. Foram aplicadas proteções contra snapshots vazios dos observadores, mas a causa completa ainda precisa ser isolada.

## Risco

Esses problemas impedem afirmar que login, menu, refresh, visual, responsividade e rotas completas funcionam em navegador real, embora a suíte de integração esteja verde.

## Fora desta etapa

Não foram iniciadas novas funcionalidades nem alterações de regra de negócio. Não há evidência de defeito de persistência nas 118 verificações aprovadas.
