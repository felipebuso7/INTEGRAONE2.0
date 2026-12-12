# Go-live — plano de 5 semanas

**Data-base:** 2026-11-26  
**Marco de produção:** 2026-12-31, condicionado à homologação aprovada.

## Semana 1 — infraestrutura e segurança

Eliminar P0: `DATABASE_URL`, checksum/histórico de migrations, schema remoto, RLS, Storage e credenciais E2E.

**Saída:** ambiente verificável e login por perfil/tenant.

## Semana 2 — homologação funcional

Executar os fluxos congelados: CRM/contratos e norma → serviço → contrato → cliente → implantação → tarefa → evidência → aprovação → progresso.

**Saída:** P1 zerado, evidências de navegador e API.

## Semana 3 — correções de homologação

Corrigir somente defeitos reproduzidos, regressões e mensagens/estados que impedirem o uso. Reexecutar testes por perfil e tenant.

**Saída:** matriz de aceite assinável, sem P0/P1 aberto.

## Semana 4 — preparação de release

- Congelar commit/release.
- Executar migrations em ambiente de staging com backup e plano de rollback.
- Validar variáveis, domínio, cookies seguros, Storage, logs e monitoramento.
- Executar smoke test pós-deploy.

**Saída:** release candidate aprovado tecnicamente.

## Semana 5 — go-live controlado

- Janela de publicação aprovada.
- Backup/verificação final.
- Aplicação de migrations pendentes com registro.
- Smoke test de login, tenant, CRM, contratos, ISO e persistência.
- Monitoramento reforçado e plano de rollback pronto.

**Saída:** produção somente se todos os critérios de go-live estiverem aprovados.

## Gate de produção

Não publicar se houver: schema remoto não verificável; migration divergente; RLS não testado; login E2E inválido; fluxo ISO quebrado; Storage não autorizado; P0/P1 aberto; build/teste vermelho; ou ausência de backup/rollback.

## Não será feito até a produção

Novos módulos, redesign amplo, integrações fiscais automáticas não homologadas e otimizações sem impacto direto nos gates.
