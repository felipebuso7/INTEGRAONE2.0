# Roteiro de homologação do GINTEGRAL

## Pré-condições externas

1. Confirmar o projeto Supabase `ovqjsrtjfonacmegjpzp` e aplicar 029, 032, 033, 034, 035, 036 e 037 pelo mecanismo autenticado de migrations.
2. Confirmar quatro tabelas operacionais de 032, `calendar_agendas`, RLS, policies e bucket privado.
3. Criar identidades independentes, sem reutilizar usuário ou `organization_id`, para dois tenants: Administrador, Comercial, Financeiro, Consultor, Auditor, Gestor de Projetos, Operacional e Cliente.
4. Configurar provedor de e-mail de homologação e gerador de PDF real; registrar segredos somente no ambiente seguro.

## Execução por papel

Para cada identidade: login, sessão, dashboard, menu, rota permitida, rota proibida por URL, reload, logout/login. Repetir leitura, criação, edição e arquivamento apenas onde a matriz de permissões permitir.

## Isolamento

Criar um registro no Tenant A e tentar, com usuário comum autenticado do Tenant B, ler, editar, arquivar, baixar documento e abrir o mesmo ID. Esperado: bloqueio consistente no endpoint e na UI. Repetir bilateralmente e para projetos, tarefas, agenda, documentos, medições e indicadores.

## Fluxo integrado

Lead → atividade → follow-up → cliente → contato → serviço/LPU → contrato → projeto → equipe → tarefa → agenda → documento/evidência → progresso → medição → boletim → PDF → e-mail → Portal.

Critério de aprovação: cada etapa persiste, aparece após reload e mantém histórico, autorização, tenant e escopo. Nenhum 503, mock, fallback ou sucesso anterior à confirmação do provedor.
