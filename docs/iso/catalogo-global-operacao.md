# Banco de Normas global

## Ativação

A migration 100 depende da estrutura administrativa anterior, incluindo 013, 043, 053, 067, 090, 091, sessão por organização e 099. Conferir histórico, integridade de 061, estrutura efetiva e grants antes de executar. Usar uma transação e validar a importação dos sete modelos de 20/12/2026 antes do commit. Não conceder a aplicação do catálogo com credencial administrativa no frontend.

O responsável pela plataforma deve verificar a identidade da organização G Integral e a associação ativa da conta com perfil admin. O administrador de banco registra o par verificado em public.gi_catalog_editors. A tabela nasce vazia e não admite atualização por usuários da aplicação. A autorização vale apenas naquela organização. Não inferir autorização a partir de nome de empresa, e-mail ou papel admin isolado.

Antes do deploy, confirmar no Supabase que o papel authenticated pode executar gi_editor, gi_catalog, gi_published_tree e gi_adopt, que usuários sem autorização não consultam gi_nodes nem gi_editions e que o papel anon não lê modelos internos. Repetir a verificação após troca de organização e nova sessão.

## Operação em /normas

Banco global de normas abre a área editorial. Cadastre o código permanente e a categoria. Em Editar versão, registre finalidade, fonte e, para premiações, edital e data. Monte a árvore a partir de Adicionar fase. Cada requisito pode ter subrequisitos e um pré-requisito. Revise os prazos dos modelos importados antes de publicar. O histórico registra a conta, data e operação. A publicação registra aprovação pelo próprio editor. A retirada impede novas adoções e preserva cópias existentes. Para uma revisão, duplique a versão anterior. Só há um rascunho por modelo.

Usar na empresa copia a publicação para o ambiente ativo do administrador local. A cópia é protegida, pode ser vinculada pelo fluxo de contratação existente e não representa uma contratação automática. Clientes e consultores continuam no fluxo de execução conforme as permissões da implantação. Notas técnicas editoriais permanecem no catálogo. Textos combinados, justificativas e indicadores usam os tipos básicos do motor existente e preservam gi_response no snapshot. A validação especializada na execução requer homologação separada.

## Verificação

Executar node scripts/verify-standard-local.mjs com PG_BIN apontando ao PostgreSQL portátil configurado no projeto. A opção GI_IMPORT_CHECK=1 também valida o lote original externo ao checkout, identificado pelo checksum no script. O ensaio cria um cluster em loopback, usa trechos do schema administrativo e encerra o servidor ao fim. Não é evidência do estado remoto.
