# Checklist de homologação Vercel

- [ ] Commit aprovado identificado.
- [ ] Preview usa o projeto Supabase de homologação.
- [ ] Variáveis de Preview configuradas sem segredos no repositório.
- [ ] `npm run build` concluído.
- [ ] `/api/health` responde HTTP 200.
- [ ] Página inicial responde HTTP 200.
- [ ] Login, sessão, Dashboard e logout aprovados.
- [ ] CRM e implantação ISO persistem registros reais.
- [ ] Storage privado, URLs assinadas e RLS testados com dois tenants.
- [ ] Migrations verificadas remotamente; nenhuma marcada sem confirmação.
- [ ] Console e rede sem erro não explicado.
- [ ] Smoke test registrado com URL, commit e horário.
- [ ] UAT formal aprovado antes da promoção para Production.
