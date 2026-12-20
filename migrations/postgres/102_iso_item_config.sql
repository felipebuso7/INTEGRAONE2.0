-- Keep published snapshots immutable. Only legacy unversioned copies inherit live fields.
alter table public.standard_items alter column response_kind set default 'text';
create or replace function public.enrich_implementation_item_requirement_config()
returns trigger language plpgsql security definer set search_path=pg_catalog,public,pg_temp
as $$
begin
 if new.source_item_id is not null then
   update public.implementation_items target
   set interpretation_internal=source.interpretation_internal,
       acceptance_criteria=source.acceptance_criteria,
       evidence_example=source.evidence_example,
       review_periodicity=source.review_periodicity,
       validation_required=source.validation_required,
       default_responsible_role_id=source.default_responsible_role_id,
       validator_role_id=source.validator_role_id,
       response_kind=source.response_kind,
       default_weight=source.default_weight,
       allows_external_link=source.allows_external_link,
       checklist_schema=source.checklist_schema,
       approval_required=source.approval_required
   from public.standard_items source join public.implementations impl on source.standard_id=impl.source_standard_id
   where target.id=new.id and target.organization_id=new.organization_id
     and source.id=new.source_item_id and source.organization_id=new.organization_id
     and impl.id=new.implementation_id and impl.organization_id=new.organization_id
     and impl.source_standard_version_id is null;
 end if;
 return new;
end $$;
