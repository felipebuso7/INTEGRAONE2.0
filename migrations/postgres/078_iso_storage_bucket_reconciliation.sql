-- Reconciliacao nao destrutiva do bucket privado usado pelo GED e pelo ISO.
-- Necessaria quando as policies existem, mas o bucket nao foi criado no Storage.
insert into storage.buckets (id, name, public)
values ('integralone-documents', 'integralone-documents', false)
on conflict (id) do update
set name = excluded.name,
    public = false;
