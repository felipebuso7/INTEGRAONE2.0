# Homologação na Vercel — Integral One

Data da preparação: 2026-12-02.

## Arquitetura publicada

- Runtime: Node.js serverless via `api/index.js`.
- Configuração: `vercel.json` encaminha as rotas para o handler único.
- Build reproduzível: `npm run build`.
- Persistência oficial: Supabase; não há SQLite no runtime.
- Healthcheck: `GET /api/health`.
- O endpoint de healthcheck valida disponibilidade da função, não a saúde do banco.

## Ambientes

Criar três conjuntos independentes no projeto Vercel: Development, Preview e Production. O `SUPABASE_URL`, o `SUPABASE_PROJECT_REF` e o `AUTH_REDIRECT_URL` devem corresponder ao mesmo ambiente. Não apontar Preview para o banco de produção sem decisão registrada.

## Publicação controlada

1. Configurar as variáveis do checklist em Preview.
2. Executar `npm run build` no commit aprovado.
3. Publicar Preview.
4. Executar `APP_URL=https://URL-DA-PREVIEW npm run smoke:homologacao` com usuário real de homologação.
5. Validar CRM, implantação ISO, Storage e RLS com o E2E do ambiente.
6. Promover para Production somente após aprovação formal.

## Limitações conhecidas

As migrations administrativas continuam dependentes de `DATABASE_URL` com privilégio PostgreSQL. O runtime não aplica DDL. A confirmação de migrations, RLS, policies e Storage deve ser feita no projeto Supabase correto antes do UAT.

Crédito de direção visual: unslop by @heydamir.
