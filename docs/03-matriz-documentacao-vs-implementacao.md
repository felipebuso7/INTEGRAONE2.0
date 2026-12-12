# Matriz de divergências: documentação, código, banco e testes

| Item | Documentação | Código/local | Banco remoto/teste | Divergência e ação |
|---|---|---|---|---|
| Escopo do MVP | Documento original exclui Portal completo, medições, boletins, treinamento e integrações | Código possui módulos para todos | Extensões não estão validadas remotamente | Definir núcleo versus extensão P1; não misturar status |
| Perfis | Documento original usa platform_admin/org_admin/manager/operator/client_manager/client_user/viewer | Migrations e UI usam admin/commercial/finance/consultant/auditor/project_manager/operational/client_viewer | Só A admin e B commercial estão utilizáveis | Consolidar catálogo e criar identidades independentes |
| 026 | Documentada como Storage/portal | Migration local existe | Bucket remoto inexistente | Aplicar pacote seguro e testar Storage autenticado |
| 027/028 | Status antigos dizem pendente | Runner/status reconhecem tabelas 027/028 | Tabelas principais estão acessíveis, mas histórico de aplicação/policies não está completo | Confirmar catálogo, constraints, RLS e policies em consulta administrativa |
| 029 | Histórico contém `DROP CONSTRAINT` | Runner não aplica diretamente; 030/032 são alternativas seguras | Quatro tabelas 032 ausentes | Aplicar 032/alternativa segura somente após acesso remoto |
| 033 | Projeto/dependências/histórico | Migration local e código dependem dela | Função remota rejeita `team_updated`; projetos/equipe retornam 503 | Aplicar 033 e validar auditoria, tarefas e agenda |
| 034 | Storage seguro recém-criado localmente | SQL aditivo pronto | Bucket remoto não existe | Aplicar 034/SQL consolidado e testar isolamento |
| CRM | Previsto no núcleo | Backend/UI/testes existem | CRM E2E passou no subconjunto após fixture | Regressão bilateral e por perfil |
| Contratos | Previsto no núcleo | Backend/UI/testes existem | Contratos E2E passou | Confirmar preço contratado, RLS e reload |
| Projetos/agenda | Núcleo | Backend/UI existem | 503 remoto por auditoria/migration | Bloqueio P1 de infra, não falha visual |
| Boletim/PDF/e-mail | Só prompts posteriores | Não há prova de provedor/PDF real no inventário | Não validado | Decidir extensão; não declarar funcional |
| E2E | Documentos antigos afirmam 11/11 ou 12/12 | Suite atual tem 12 specs | Execução recente: 2 passaram e 3 falharam no subconjunto; suite completa tem seletores desatualizados | Atualizar contrato dos testes sem enfraquecer comportamento |
| Login/admin | Testes antigos esperam “Acesso”/“Minha conta” | UI atual usa “Entrar no Integral One”/Dashboard | Falhas de seletor, não evidência de auth quebrada | Alinhar testes ao produto atual após confirmar fluxo |
| API | Documentos históricos citam versões e convenções variadas | Código usa `/api/...` | Testes cobrem rotas atuais | Produzir contrato real por módulo; não inventar `/api/v1` |
| Mocks/fallbacks | Regras proíbem | Código contém testes/fixtures e alguns textos de fallback defensivo | Necessária revisão por fluxo | Separar fallback de erro de mock; remover qualquer substituição de dados reais |

## Conclusão

O maior desvio não é de existência de telas: é a diferença entre um backend local exercitável e um ambiente remoto ainda sem migrations operacionais, Storage e perfis independentes. O primeiro caminho de recuperação é infraestrutura remota e segurança; UI não deve mascarar esse estado.

