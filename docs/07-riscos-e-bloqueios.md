# Riscos, bloqueios e decisões

## Bloqueios externos atuais

1. **Aplicação remota de migrations:** não há `DATABASE_URL` nem Supabase CLI no ambiente; o runner local não pode aplicar 032/033/034. Ação mínima: abrir SQL Editor autenticado no projeto correto ou fornecer conexão PostgreSQL segura; executar o pacote `docs/recovery/mvp-remote-recovery.sql` e validar cada recurso.
2. **Storage:** bucket `integralone-documents` retorna `Bucket not found` autenticado. Ação mínima: executar `migrations/postgres/034_safe_storage_policies.sql` (ou pacote consolidado) no projeto correto e testar com sessões A/B.
3. **Identidades:** faltam usuários independentes Financeiro, Consultor, Auditor, Gestor de Projetos e Cliente/Visualizador. Ação mínima: criar/convidar cada usuário no ambiente de homologação, associar ao tenant e escopo corretos, armazenar senhas apenas em variáveis seguras.
4. **PDF/e-mail:** provedor e implementação real não estão confirmados. Ação mínima: decidir se é extensão do release; se sim, fornecer/configurar provedor e validar entrega. Não mostrar sucesso antes da confirmação.

## Riscos técnicos

- Erros upstream são frequentemente convertidos em 503 por `src/server.js`, dificultando diagnóstico; preservar causa correlacionada em logs sem expor segredo.
- A taxonomia de perfis diverge entre documentos, migrations e UI; isso pode liberar/ocultar recursos incorretamente.
- E2E com seletores antigos pode gerar falso negativo, mas relaxar asserções pode esconder regressão; atualizar o contrato para a UI vigente e manter asserts de autorização.
- Status de migration local não prova aplicação remota.
- Ajustes de fixtures de homologação podem deixar artefatos; limpar/arquivar apenas por operação autorizada e rastreável, sem apagar dados.

## Decisão atual

Go/no-go: **não pronto para homologação/produção**. O bloqueio é objetivo e reproduzível: schema/função remota desatualizada, bucket ausente e perfis independentes incompletos. O primeiro item executável desbloqueado é preparar e verificar o pacote seguro de infra e o diagnóstico remoto; a aplicação exige a ação externa acima.

