# Product Truth — Integral One 2.0

Data: 2026-11-28  
Escopo: recuperação e reconciliação; nenhuma nova funcionalidade implementada nesta etapa.

## Fonte original

Os documentos canônicos em `ESCOPO/` definem o MVP como uma plataforma SaaS multi-tenant com a seguinte espinha dorsal:

`Lead → Cliente → Contrato → Projeto/Tarefa → Norma/Template → Agenda → persistência segura`

O MVP original prioriza autenticação/sessão, organizações e tenancy, papéis, CRM, agenda básica, clientes, catálogo, contratos, projetos/tarefas e templates de normas. Treinamentos, alocações, portal externo completo, GED avançado, medições, boletins, financeiro avançado, integrações e IA aparecem como fora do MVP inicial ou como evolução posterior.

## Regras não negociáveis

- `organization_id` é o tenant lógico e deve ser derivado da sessão, nunca confiado ao payload.
- RLS deve reforçar o isolamento no PostgreSQL/Supabase.
- Nenhuma funcionalidade é pronta apenas por possuir tela, rota, build ou resposta HTTP 200.
- Sucesso exige persistência real, autorização, tenant, recarregamento, teste e evidência.
- Conversão comercial deve ser idempotente e preservar histórico.
- Serviço contratado é diferente de item de catálogo, contrato e projeto.
- Norma modelo é diferente da implantação do cliente; a implantação deve usar uma cópia/snapshot versionado.
- Dados de negócio devem usar PostgreSQL/Supabase e Storage privado; mock, SQLite e fallback de sucesso são proibidos em produção.

## Fluxo vertical mínimo recuperado

`Lead → Cliente → Contrato → Norma → Implantação ISO → Tarefas → Documentos → Agenda → Progresso`

Esse é o fluxo que deve receber prioridade de estabilização e evidência ponta a ponta antes de qualquer expansão.

## Divergência relevante da visão original

O código atual foi ampliado para além do MVP original: existem módulos e migrations locais para portal, GED, treinamentos, alocações, medições, boletins e modelos operacionais. Isso não torna esses módulos aprovados; eles devem ser tratados como evolução parcial até que persistência remota, RLS, Storage e navegador sejam comprovados.

## Estado de evidência

- Fato confirmado localmente: 65 migrations PostgreSQL, 33 arquivos de teste, build/lint/typecheck aprovados e 118 testes automatizados aprovados.
- Fato confirmado localmente: REST do Supabase responde, mas não fornece prova suficiente de histórico de migrations, constraints, RLS, policies ou Storage.
- Fato confirmado: `npm run db:verify` está bloqueado sem `DATABASE_URL`.
- Inferência operacional: o produto possui uma base funcional local ampla, mas não há evidência suficiente para classificá-lo como MVP homologado remotamente.
