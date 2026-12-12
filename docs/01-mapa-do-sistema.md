# Integral One — Mapa do sistema

## Escopo da inspeção

- Data da inspeção: 2026-11-16.
- Raiz inspecionada: `INTEGRAONE_V2`.
- Evidência observada: a raiz contém somente `ESCOPO/` com quatro arquivos Markdown.
- Não foram encontrados arquivos de aplicação, manifesto de dependências, configuração, migrations, testes, CI/CD ou código executável.
- Os documentos em `ESCOPO/` foram tratados como requisitos e contexto de produto, não como evidência de implementação.

## Inventário técnico confirmado

| Item | Resultado | Evidência | Situação |
|---|---|---|---|
| Frontend | Não localizado | Nenhum `package.json`, `src/`, `app/`, `pages/` ou equivalente na raiz | NÃO ENCONTRADO |
| Backend/API | Não localizado | Nenhum servidor, rota, função ou manifesto de backend | NÃO ENCONTRADO |
| Banco de dados | Não localizado | Nenhuma migration, schema, dump ou configuração de banco | NÃO ENCONTRADO |
| Autenticação | Não localizada | Nenhum provedor, configuração ou fluxo implementado | NÃO ENCONTRADO |
| ORM/data access | Não localizado | Nenhum pacote ou camada de acesso identificável | NÃO ENCONTRADO |
| Rotas frontend | Não localizadas | Nenhum código de roteamento | NÃO ENCONTRADO |
| Endpoints backend | Não localizados | Nenhum contrato ou implementação de endpoint | NÃO ENCONTRADO |
| RLS/tenant | Não localizado | Apenas requisitos descritos nos documentos | NÃO CONFIRMADO |
| Papéis/permissões | Não localizados | Apenas matriz conceitual nos documentos | NÃO CONFIRMADO |
| Variáveis de ambiente | Não localizadas | Nenhum `.env*`, exemplo ou configuração | NÃO ENCONTRADO |
| Testes | Não localizados | Nenhuma pasta ou configuração de testes | NÃO ENCONTRADO |
| Build/migration commands | Não identificados | Nenhum manifesto ou script | NÃO CONFIRMADO |
| Integrações externas | Não implementadas | Menções somente em requisitos | NÃO CONFIRMADO |

## Rotas e endpoints

Nenhuma rota ou endpoint pôde ser mapeado com evidência de código. As rotas e APIs devem ser definidas na Fase 1, após a escolha da stack e a criação do esqueleto executável.

## Conclusão

O estado atual é documental, não operacional. Não há base técnica suficiente para afirmar que qualquer módulo funciona, está quebrado ou está parcialmente implementado. A próxima tarefa objetiva é criar a fundação do projeto em repositório controlado, sem marcar funcionalidades como prontas antes dos testes previstos.
