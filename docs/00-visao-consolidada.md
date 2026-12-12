# Integral One V2 — visão consolidada

> Documento atual do rebaseline. Documentos anteriores permanecem como histórico e não devem ser usados como status atual sem confirmação no código, no banco remoto e nos testes.

## Propósito

O Integral One é um SaaS B2B multi-tenant para organizações que vendem e executam serviços profissionais, especialmente jornadas de gestão, implantação e acompanhamento ISO, mas também serviços operacionais não ISO. A proposta é concentrar o ciclo comercial e operacional em dados persistidos, com escopo por organização, cliente e projeto, histórico e autorização no backend.

O problema de negócio é a fragmentação entre oportunidades, contratos, serviços, projetos, tarefas, documentos, agenda e evidências. O produto deve transformar esse ciclo em uma sequência rastreável:

`Comercial → Cliente → Contrato → Serviço → Projeto → Equipe → Tarefa → Evidência → Progresso → Medição`

## Público e proposta de valor

- organizações prestadoras de serviços com múltiplos clientes e contratos;
- equipes comerciais, financeiras, consultivas, operacionais e de projetos;
- clientes que precisam acompanhar entregas, documentos e aprovações;
- administradores responsáveis por pessoas, escopos, tenants e segurança.

O valor principal é permitir que cada pessoa veja e execute apenas o trabalho autorizado, sem perder a continuidade entre vendas, execução e comprovação da entrega.

## Modelo de dados e segurança

O sistema é multi-tenant. A organização/tenant ativo deve ser derivado da sessão e validado no backend; `organization_id` vindo do navegador não é uma autoridade. Recursos devem ser filtrados por organização e, quando aplicável, por cliente, contrato, projeto ou atribuição. RLS, policies, Storage privado e autorização de endpoint são requisitos conjuntos.

Perfis previstos no código e nas decisões recentes: Administrador Master, Administrador da organização, Comercial, Financeiro, Consultor, Auditor, Gestor de Projetos, Operacional e Cliente/Visualizador. A nomenclatura histórica também contém `manager`, `operator`, `client_manager`, `client_user` e `viewer`; essa divergência precisa ser resolvida antes de go-live.

## Fluxos de negócio consolidados

### 1. Lead → cliente → contrato → serviço

- **Atores:** Comercial, gestor, administrador.
- **Entradas:** lead, contato, origem, etapa, follow-up, serviço de interesse e valor estimado.
- **Etapas:** criar/editar lead, registrar atividade, agendar follow-up, converter sem duplicar cliente, criar contato, selecionar serviços reais da LPU, criar contrato.
- **Dados:** lead, atividade, cliente, contato, contrato, item de contrato e preço contratado.
- **Permissões:** Comercial na carteira; gestor/administrador conforme escopo; nenhum acesso entre tenants.
- **Saídas:** cliente e contrato rastreáveis, com histórico e vínculo ao serviço.
- **Aceite:** o registro permanece após reload e novo login; edição, arquivamento, conversão e vínculos aparecem nas telas relacionadas.

### 2. Contrato → projeto → equipe → tarefa → agenda

- **Atores:** Gestor de Projetos, Consultor, Operacional e administrador.
- **Entradas:** contrato, serviço, cliente, responsáveis, equipe, prazos e prioridades.
- **Etapas:** criar projeto, atribuir equipe, criar tarefa, registrar dependência, agendar atividade, concluir/reabrir conforme permissão.
- **Dados:** projeto, membro de equipe, tarefa, dependência, evento de agenda e histórico.
- **Saídas:** progresso calculado das tarefas persistidas e agenda navegável.
- **Aceite:** criação e vínculo funcionam sem 503; status, prazo, responsável e progresso persistem e respeitam escopo.

### 3. Norma → implantação → requisito → tarefa → documento → evidência

- **Atores:** Consultor, Auditor, Gestor e Cliente quando autorizado.
- **Entradas:** norma, cláusula, requisito, fase, tarefa e evidência.
- **Etapas:** criar/selecionar implantação, organizar requisitos, executar tarefas, anexar documento/evidência e acompanhar progresso.
- **Dados:** norma, implantação, requisito, documento, versão, evidência e histórico.
- **Aceite:** Storage privado, links assinados expiráveis, versão e autor persistidos; Auditor consulta sem editar.

### 4. Serviço contratado → operação → medição → boletim

- **Atores:** Operacional, Financeiro, Gestor e Cliente.
- **Entradas:** competência, atividade, quantidade, preço contratado e descontos autorizados.
- **Etapas:** registrar, revisar, aprovar/contestar, encerrar competência e gerar boletim.
- **Saídas:** medição e boletim persistidos, com histórico.
- **Extensão de release:** PDF e e-mail reais dependem de implementação e provedor confirmados; não há evidência suficiente para considerar entregues.

### 5. Cliente → Portal → tarefas → documentos → aprovações

- **Atores:** Cliente/Visualizador e equipe interna.
- **Entradas:** recursos explicitamente publicados ao cliente.
- **Saídas:** visão de serviços, projetos, tarefas, documentos, aprovações e boletins autorizados.
- **Aceite:** cliente não vê CRM, Administração, outros clientes, UUIDs ou outro tenant; downloads são assinados e expiram.

### 6. Serviço não ISO → execução → evidência → medição → encerramento

- **Atores:** Operacional, Gestor, Financeiro e Cliente conforme escopo.
- **Entradas:** modelo de execução, rota/indicadores, atividade e evidência.
- **Saída:** operação encerrada e medição vinculada.
- **Aceite:** tabelas operacionais, RLS, histórico, persistência e E2E remoto confirmados.

## Decisão de escopo

O documento original do MVP (`ESCOPO/INTEGRAL_ONE_VISAO_PRODUTO_MVP_SAAS.md`) coloca no núcleo autenticação, organizações, usuários, CRM, agenda, clientes, catálogo, contratos, projetos, tarefas e normas, e deixa fora do MVP inicial portal completo, treinamento, alocações, medições/boletins, integrações e automações complexas. Prompts posteriores ampliaram o MVP para GED, Portal, medições, PDF e e-mail.

Esta divergência é material. O rebaseline adota como **MVP núcleo** os fluxos 1 e 2, com fundação de segurança, e uma versão mínima validada de documentos/Portal. Medições e boletins são **extensão P1 de release** até que o banco remoto, Storage, PDF e e-mail sejam comprovados. Isso evita declarar como entregue algo que a documentação original não exigia e que a evidência atual não confirma.

