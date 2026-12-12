# PMO 02 — Mapa de fluxos verticais

**Data:** 2026-11-20  
**Status:** mapeado com evidência local; aprovação remota pendente.

Legenda: **L** tela/rota; **B** backend; **D** banco/migration; **A** autorização; **P** persistência; **E** evidência local; **R** risco/bloqueio remoto.

| Fluxo | Início e próximo usuário | Dados e pontos de quebra | L/B/D/A/P/E | Estado PMO |
|---|---|---|---|---|
| Lead → cliente | Leads → conversão → Clientes | lead, histórico, cliente; duplicidade, atomicidade e tenant | L/B/D/A/P/E local | Parcial: R |
| Cliente → contrato | Clientes → Contratos | cliente ativo, itens LPU, termos; seletor e integridade | L/B/D/A/P/E local | Parcial: R |
| Contrato → serviço | Contrato → itens/LPU | serviço, preço, norma/modelo; preço confiável só no backend | L/B/D/A/P/E local | Parcial: R |
| Serviço → projeto/execução | Contrato → Projeto/Operação | modelo versionado, responsáveis, prazos | L/B/D/A/P/E local | Parcial: R |
| Norma modelo → implantação | Modelo → contrato → implantação | snapshot, fases, itens, tarefas; trigger/RPC remoto | L/B/D/A/P/E local | Parcial: R |
| Requisito → evidência | Implantação → resposta/upload → aprovação | resposta, Storage, review, histórico; RLS/Storage | L/B/D/A/P/E local | Parcial: R |
| Tarefa → Agenda | item/tarefa com prazo → evento | vínculo, fuso, duplicidade, perfil | L/B/D/E local; RLS R | Parcial: R |
| Treinamento → medição | execução → fechamento → medição | documentos obrigatórios, participantes, valor de contrato | B/D/E local | Parcial: R |
| Alocação → apontamento | alocação → presença/ocorrência | horas, crédito, aprovação, BM | B/D/E local | Parcial: R |
| Apontamento → ajuste | ocorrência → crédito/desconto → BM | justificativa, aprovação, vínculo de competência | B/D/E local | Parcial: R |
| Execução → BM | OS/serviço concluído → medição | itens, totais, status e histórico | B/D/E local | Parcial: R |
| BM → preparação financeira | BM → PDF/prévia de e-mail | PDF persistido; provedor não deve ser declarado enviado | B/D/E local | Parcial: R/provedor |
| Portal → aprovação | cliente autenticado → documentos/ajustes | customer_id da sessão, somente escopo próprio | B/D/E local; RLS R | Parcial: R |
| Dashboard → persistência | dashboard → listas filtradas | nenhum número sem origem e período | L/B/D local | Parcial |

## Critério de continuidade

Cada fluxo deve terminar com um registro que o próximo perfil consegue localizar sem conhecer IDs. A homologação deve repetir: criar, recarregar, sair, entrar, acessar registro relacionado, alterar ID para outro tenant e verificar console/rede.

## Bloqueios comuns

- migrations e funções remotas não confirmadas;
- fixtures de A/B apontando para o mesmo tenant;
- perfis novos dependentes de `organization_profile_assignments` sem prova autenticada;
- Storage privado e links autorizados não verificáveis por REST anônimo;
- PDF/e-mail e integrações externas dependentes de configuração real.

