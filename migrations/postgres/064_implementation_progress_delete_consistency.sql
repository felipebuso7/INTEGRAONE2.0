-- Mantém o progresso persistido consistente após exclusões/arquivamentos lógicos.
-- Aditiva e não destrutiva. Itens ativos entram no denominador;
-- approved/completed contam; sem itens o progresso permanece 0.
-- Itens opcionais ativos seguem a mesma regra: permanecem no denominador e
-- só contam quando concluídos/aprovados.

drop trigger if exists implementation_items_progress_after_delete on public.implementation_items;
create trigger implementation_items_progress_after_delete
after delete on public.implementation_items
for each row execute function public.recalculate_implementation_progress_from_row();

drop trigger if exists implementation_tasks_progress_after_delete on public.implementation_tasks;
create trigger implementation_tasks_progress_after_delete
after delete on public.implementation_tasks
for each row execute function public.recalculate_implementation_progress_from_row();

drop trigger if exists implementation_documents_progress_after_delete on public.implementation_documents;
create trigger implementation_documents_progress_after_delete
after delete on public.implementation_documents
for each row execute function public.recalculate_implementation_progress_from_row();

drop trigger if exists implementation_responses_progress_after_delete on public.implementation_item_responses;
create trigger implementation_responses_progress_after_delete
after delete on public.implementation_item_responses
for each row execute function public.recalculate_implementation_progress_from_row();

drop trigger if exists implementation_evidence_progress_after_delete on public.implementation_evidence;
create trigger implementation_evidence_progress_after_delete
after delete on public.implementation_evidence
for each row execute function public.recalculate_implementation_progress_from_row();
