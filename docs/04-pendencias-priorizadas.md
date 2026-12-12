# Pendências priorizadas

## Critério de severidade

- **P0:** risco de segurança, perda/corrupção de dados ou autenticação/isolamento quebrados.
- **P1:** núcleo do MVP indisponível, sem persistência ou sem validação remota.
- **P2:** usabilidade, acessibilidade, documentação e observabilidade importantes.
- **P3:** otimização e refatoração sem impacto imediato no aceite.

Não há P0 reproduzido como acesso cruzado confirmado nesta execução; contudo, RLS e isolamento remoto ainda não estão comprovados. Portanto o go-live permanece bloqueado até a validação prática.

| ID | Pri. | Pendência/causa | Evidência | Dependência | Correção | Aceite | Esforço |
|---|---|---|---|---|---|---|---|
| P1-01 | P1 | 032 e 033 não aplicadas no Supabase | Quatro tabelas operacionais retornam 404; `team_updated` remoto é inválido; projetos/equipe 503 | Acesso SQL/CLI/Postgres | Aplicar SQL seguro 032/033; confirmar schema e auditoria | Projetos, equipes, tarefas e agenda sem 503 e persistentes | M |
| P1-02 | P1 | Storage privado inexistente | Bucket `integralone-documents` retorna Bucket not found | SQL autenticado | Aplicar 034/pacote seguro | upload/download assinado A funciona; B é bloqueado; link expirado falha | M |
| P1-03 | P0/P1 | RLS/policies e isolamento bilateral não comprovados | Status anônimo não prova RLS; perfis/tenants incompletos | Consulta autenticada/admin e usuários A/B | Inspecionar `pg_policies`, RLS e executar testes com sessões reais | leitura/escrita/ID alterado entre tenants retornam 403/404 conforme política | M |
| P1-04 | P1 | Identidades independentes ausentes | Só admin A e commercial B disponíveis | Administrador do ambiente de homologação | Criar Financeiro, Consultor, Auditor, Gestor e Cliente com escopos reais | cada perfil passa login/menu/URL/API/reload/logout | M |
| P1-05 | P1 | Projetos, normas e medições não completam vertical E2E | E2E subset: 3 falhas por 503 de equipe/projeto | P1-01 | Reexecutar e corrigir payload/query/RLS | fluxo contrato→projeto→tarefa→agenda→medição persiste | L |
| P1-06 | P1 | PDF/e-mail de boletim sem evidência real | nenhum provedor/PDF confirmado no inventário | Decisão de escopo + credencial de provedor | Implementar ou remover explicitamente da release | PDF do banco e entrega confirmada, sem sucesso artificial | L |
| P1-07 | P1 | E2E com contrato de UI antigo | expectativas “Minha conta”/“Acesso” não correspondem à UI atual | Decisão de UX atual | Ajustar seletores/assertions sem relaxar autorização | suite passa com fluxo real e sem skips corrigíveis | S |
| P2-01 | P2 | Matriz de perfis e nomes divergentes | catálogo histórico e atual não coincidem | P1-03 | consolidar códigos, rótulos e escopos | uma fonte de verdade usada por backend/menu/testes | M |
| P2-02 | P2 | Documentação contraditória | docs 56/recovery antigos têm status divergente | rebaseline atual | marcar histórico e referenciar docs 00–07 | nenhum status antigo é usado como evidência atual | S |
| P2-03 | P2 | UI/UX e acessibilidade ainda sem validação por perfil | screenshots existem, funcionalidade não | P1-03 | regressão visual + axe/teclado | sem clipping, foco visível e estados reais | M |
| P2-04 | P2 | observabilidade insuficiente para distinguir upstream 503 | `server.js` mapeia muitos erros para 503 | P1-01 | preservar causa/log correlacionado e mensagem segura | logs identificam tabela/função sem vazar segredo | S |
| P3-01 | P3 | duplicação de scripts/UI legados | múltiplos `agenda-ui*`, `documents-ui*`, patches no servidor | estabilidade do núcleo | consolidar após homologação | sem regressão e sem código morto | M |

