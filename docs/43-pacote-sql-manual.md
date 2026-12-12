# Pacote SQL manual — migrations pendentes

## Objetivo

`supabase_pending_migrations.sql` foi gerado localmente para aplicação manual no projeto Supabase `IntegraOne`. O arquivo não contém secrets e não é uma confirmação de aplicação remota.

## Conteúdo reconciliado

As migrations incluídas são `007` a `023`, pois somente `001` a `006` possuem evidência anterior de entidades acessíveis no projeto remoto. A evidência não permite afirmar que qualquer arquivo foi aplicado individualmente pelo SQL Editor.

Ordem relevante:

1. `007` catálogo de serviços;
2. `008` contexto de tenant ativo;
3. `009` guards de segurança;
4. `010` persistência atômica;
5. `011` auditoria;
6. `012` integridade;
7. `013` normas;
8. `014` projetos e tarefas;
9. `015` políticas comerciais;
10. `016` implantações ISO;
11. `017` contratos;
12. `018` RLS de normas;
13. `019` modelos de execução;
14. `020` treinamentos;
15. `021` alocações profissionais;
16. `022` agenda e ritos;
17. `023` documentos e GED.

## Segurança da revisão local

Foi verificada a ausência de `DROP TABLE`, `TRUNCATE` e `DELETE FROM` nas migrations locais. Existem comandos `DROP POLICY` e `DROP TRIGGER` usados para tornar policies/triggers idempotentes; eles não apagam tabelas nem dados, mas devem ser revisados antes da aplicação manual.

## Execução manual recomendada

No SQL Editor do projeto correto, confirmar o Project Reference e executar uma migration por vez, na ordem, com parada ao primeiro erro. Após cada execução, confirmar tabelas, funções, foreign keys, índices, `relrowsecurity` e policies. Não marcar uma migration como aplicada somente porque o arquivo foi colado ou executado sem erro visual.

## Bloqueio atual

O canal automatizado do navegador não permitiu observar o SQL Editor. Portanto, nenhuma migration `007`–`023` foi declarada aplicada nesta reconciliação.

## Correção da migration 020

A versão anterior falhava na criação das FKs compostas porque `training_classes` e `training_participants` não declaravam uma chave única `(id, organization_id)`. A migration agora declara essas constraints na criação e possui blocos idempotentes para adicioná-las caso as tabelas tenham sido criadas parcialmente antes da falha. O pacote foi regenerado após a correção.
