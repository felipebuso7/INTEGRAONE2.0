# Integral One — Backlog prioritário para SaaS comercial

**Data:** 2026-11-29

## P0 — antes de qualquer piloto comercial

1. Obter acesso PostgreSQL privilegiado ao projeto correto do Supabase.
2. Reconciliar as 74 migrations, incluindo divergências 061 e pendências 062–074.
3. Confirmar schema ISO: modelos, versões, snapshot, dependências e implantação.
4. Executar testes bilaterais de RLS em dois tenants e perfis independentes.
5. Validar Storage privado, vínculo tenant/cliente e downloads autorizados/negados.
6. Definir homologação e produção separadas.
7. Configurar provedor de deploy, domínio, HTTPS, CORS, variáveis e rollback.
8. Executar backup/restauração e registrar o procedimento.

## P1 — antes do go-live operacional

9. Rodar E2E remoto do fluxo comercial completo.
10. Rodar E2E remoto do fluxo ISO completo.
11. Conciliar treinamento e alocação com medição/BM.
12. Confirmar Agenda, ritos, fusos e recorrência.
13. Validar dashboards contra consultas autorizadas e dados reais.
14. Configurar observabilidade, alertas e healthcheck.
15. Executar UAT com Administrador, Comercial, Consultor, Gestor, Financeiro, Auditor e Cliente.

## P2 — estabilização pós-go-live

16. Consolidar scripts duplicados de navegação e UX.
17. Unificar estados globais de loading, erro, vazio e confirmação.
18. Reduzir scripts de mutação concorrentes no AppShell.
19. Melhorar performance de carregamento inicial e cache.
20. Criar relatórios executivos de operação, risco e receita.

## P3 — depois da operação estável

21. Evoluções de automação e notificações.
22. Integrações externas com fiscal/ERP, após contrato de interface aprovado.
23. Recursos analíticos avançados e inteligência operacional.

## Definição de pronto

Cada item de P0/P1 exige: ambiente identificado, passo reproduzível, evidência anexada, resultado esperado/obtido, teste de regressão e responsável pelo aceite.
