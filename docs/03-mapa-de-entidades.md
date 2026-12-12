# Integral One — Mapa de entidades

## Entidades previstas pelo escopo, não confirmadas no código

| Entidade | Tabela | Chave primária | tenant_id | Relacionamentos principais | Integridade/RLS/histórico | Situação atual |
|---|---|---|---|---|---|---|
| Usuário/perfil | Não encontrada | Não confirmado | Não confirmado | auth, membros | Não confirmado | NÃO ENCONTRADO |
| Organização | Não encontrada | Não confirmado | É o tenant | membros, clientes, projetos | Não confirmado | NÃO ENCONTRADO |
| Membro/papel/permissão | Não encontrada | Não confirmado | Organização | usuário, organização, papel | Não confirmado | NÃO ENCONTRADO |
| Prospect/oportunidade | Não encontrada | Não confirmado | Esperado | contatos, atividades, propostas | Não confirmado | NÃO ENCONTRADO |
| Atividade/follow-up | Não encontrada | Não confirmado | Esperado | prospect, usuário | Não confirmado | NÃO ENCONTRADO |
| Proposta/itens/versão | Não encontrada | Não confirmado | Esperado | prospect, catálogo, conversão | Snapshot/idempotência não confirmados | NÃO ENCONTRADO |
| Cliente/contato | Não encontrada | Não confirmado | Esperado | contratos, projetos, portal | Não confirmado | NÃO ENCONTRADO |
| Serviço/LPU | Não encontrada | Não confirmado | A definir | itens de proposta/contrato | Snapshot de preço não confirmado | NÃO ENCONTRADO |
| Contrato/itens contratados | Não encontrada | Não confirmado | Esperado | cliente, serviços, projetos | Versionamento não confirmado | NÃO ENCONTRADO |
| Projeto/tarefa/agenda | Não encontrada | Não confirmado | Esperado | contrato, equipe, documentos | Escopo por projeto não confirmado | NÃO ENCONTRADO |
| Norma/template/requisito | Não encontrada | Não confirmado | A definir | implantação, itens, documentos | RLS e cópia operacional não confirmados | NÃO ENCONTRADO |
| Documento/evidência | Não encontrada | Não confirmado | Esperado | cliente, projeto, requisito | Storage/versão/aprovação não confirmados | NÃO ENCONTRADO |
| Auditoria/notificação | Não encontrada | Não confirmado | Esperado | ator, organização, recurso | Retenção e integridade não confirmadas | NÃO ENCONTRADO |
| Medição/financeiro | Não encontrada | Não confirmado | Esperado | contrato, serviço, aprovação | Fora da implementação observada | NÃO ENCONTRADO |

## Limites da evidência

Os nomes acima são uma consolidação dos documentos de escopo. Não há schema local para confirmar nomes de tabelas, chaves, índices, constraints, foreign keys, triggers, políticas RLS ou histórico. Esses itens devem ser definidos e testados em migrations versionadas na Fase 1.
