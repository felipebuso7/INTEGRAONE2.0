# Rollback

1. Identificar a versão/commit da Preview ou Production que apresentou o defeito.
2. Interromper promoção e preservar logs/request IDs.
3. Na Vercel, promover novamente a última deployment aprovada pelo painel ou CLI oficial.
4. Não reverter migrations automaticamente. Migrations aplicadas são aditivas e devem ser corrigidas por nova migration versionada.
5. Confirmar `/api/health`, login, Dashboard, logout e uma leitura autorizada após o rollback.
6. Registrar causa, versão revertida e resultado do smoke test.

O rollback de aplicação não desfaz dados do Supabase. Qualquer recuperação de dados exige backup e aprovação específica.
