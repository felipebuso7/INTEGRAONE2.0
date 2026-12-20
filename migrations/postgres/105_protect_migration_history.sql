-- On fresh installs the migration runner owns this table. Browser roles must never write the ledger.
do $guard$
begin
 if to_regclass('public.integralone_migration_history') is not null then
  alter table public.integralone_migration_history enable row level security;
  revoke all privileges on table public.integralone_migration_history from public, anon, authenticated;
  if has_table_privilege('anon','public.integralone_migration_history','SELECT,INSERT,UPDATE,DELETE')
    or has_table_privilege('authenticated','public.integralone_migration_history','SELECT,INSERT,UPDATE,DELETE') then
    raise exception 'Unexpected inherited migration history privileges';
  end if;
 end if;
end $guard$;
