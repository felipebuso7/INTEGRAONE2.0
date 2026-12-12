# Plano de rollback

1. Interromper o tráfego da versão candidata.
2. Reapontar o domínio para a última versão aprovada.
3. Não reverter migrations automaticamente.
4. Se uma migration tiver sido aplicada, executar apenas uma migration corretiva aditiva após diagnóstico PostgreSQL.
5. Restaurar backup somente com decisão explícita e validação de integridade.
6. Reexecutar healthcheck, login, leitura de CRM, implantação ISO, Storage e logout.
7. Registrar versão, horário, causa, impacto e evidência.

O rollback de código não substitui rollback de schema. A versão do código e a versão mínima do banco devem ser registradas antes de cada release.
