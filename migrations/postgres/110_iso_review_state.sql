-- Keep lifecycle decisions distinct from legacy file receipt state.
alter table public.implementation_documents add column if not exists review_state text
 check (review_state is null or
 (review_state in ('sent','under_review') and status='received') or
 (review_state in ('needs_correction','obsolete') and status='rejected') or
 (review_state='approved' and status='approved'));
