-- SCP-15 final backend alignment migration.
-- Target schema verified from the supplied 2026-12-18 database audit:
-- internships.id/career_path_id uuid; skills.id bigint;
-- internship_skills.internship_id uuid, skill_id bigint.
-- This migration adds the missing verification_details column and aligns
-- both admin helper functions and the two frontend RPC contracts.
--
-- IMPORTANT: Review the preflight audit and take a database backup first.
-- Do not run this against a different Supabase project.

begin;

do $preflight$
begin
  if to_regclass('public.profiles') is null
     or to_regclass('public.career_paths') is null
     or to_regclass('public.skills') is null
     or to_regclass('public.internships') is null
     or to_regclass('public.internship_skills') is null then
    raise exception 'SCP-15 preflight failed: required table is missing.';
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='profiles'
      and column_name='id' and data_type='uuid'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='profiles'
      and column_name='role'
  ) then
    raise exception 'SCP-15 preflight failed: expected profiles(id uuid, role) schema.';
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='career_paths'
      and column_name='id' and data_type='uuid'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='career_paths'
      and column_name='is_active' and data_type='boolean'
  ) then
    raise exception 'SCP-15 preflight failed: expected career_paths(id uuid, is_active boolean).';
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='skills'
      and column_name='id' and data_type='bigint'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='skills'
      and column_name='is_active' and data_type='boolean'
  ) then
    raise exception 'SCP-15 preflight failed: skills.id must be bigint and is_active boolean.';
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='internships'
      and column_name='id' and data_type='uuid'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='internships'
      and column_name='career_path_id' and data_type='uuid'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='internships'
      and column_name='checked_at' and data_type='timestamp with time zone'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='internships'
      and column_name='listing_type'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='internships'
      and column_name='listing_status'
  ) then
    raise exception 'SCP-15 preflight failed: internships schema differs from the audited schema.';
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='internship_skills'
      and column_name='internship_id' and data_type='uuid'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='internship_skills'
      and column_name='skill_id' and data_type='bigint'
  ) then
    raise exception 'SCP-15 preflight failed: internship_skills must use uuid/bigint keys.';
  end if;

  if exists (
    select 1 from public.internships
    where listing_type is null
       or listing_type not in ('Demo','Real','Historical')
       or listing_status is null
       or listing_status not in ('Draft','Published','Archived')
  ) then
    raise exception 'SCP-15 preflight failed: existing internship rows contain invalid listing_type/listing_status values.';
  end if;
end;
$preflight$;

alter table public.internships
  add column if not exists verification_details text;

-- Add database-level guards for direct administrator table updates as well
-- as RPC calls. Existing data was checked above before these are validated.
do $constraints$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.internships'::regclass
      and conname = 'scp15_internships_listing_type_check'
  ) then
    alter table public.internships
      add constraint scp15_internships_listing_type_check
      check (listing_type in ('Demo','Real','Historical')) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.internships'::regclass
      and conname = 'scp15_internships_listing_status_check'
  ) then
    alter table public.internships
      add constraint scp15_internships_listing_status_check
      check (listing_status in ('Draft','Published','Archived')) not valid;
  end if;
end;
$constraints$;

alter table public.internships
  validate constraint scp15_internships_listing_type_check;
alter table public.internships
  validate constraint scp15_internships_listing_status_check;

-- Canonical role check: case/whitespace-insensitive admin and administrator.
create or replace function public.is_scp_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and lower(btrim(coalesce(p.role, ''))) in ('admin', 'administrator')
  );
$function$;

-- Existing RLS policies and older RPCs may reference this second helper.
-- Delegate it to the canonical helper so authorization cannot disagree.
create or replace function public.scp15_is_admin_v2()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select public.is_scp_admin();
$function$;

revoke all on function public.is_scp_admin() from public, anon;
revoke all on function public.scp15_is_admin_v2() from public, anon;
grant execute on function public.is_scp_admin() to authenticated;
grant execute on function public.scp15_is_admin_v2() to authenticated;

alter table public.internships enable row level security;
alter table public.internship_skills enable row level security;

-- Keep existing student published-only SELECT policies. Existing admin INSERT,
-- UPDATE and admin SELECT policies continue to work through the normalized helper.

create or replace function public.scp15_save_internship(
  p_internship jsonb,
  p_skill_ids bigint[] default '{}'::bigint[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_id uuid;
  v_career_id uuid;
  v_title text;
  v_company text;
  v_description text;
  v_eligibility text;
  v_source_url text;
  v_verification_details text;
  v_checked_at timestamptz;
  v_type text;
  v_status text;
  v_skill_ids bigint[];
  v_rows integer;
begin
  if not public.is_scp_admin() then
    raise exception 'Administrator access required'
      using errcode = '42501';
  end if;

  if p_internship is null or jsonb_typeof(p_internship) <> 'object' then
    raise exception 'Internship payload must be a JSON object';
  end if;

  v_title := nullif(btrim(p_internship->>'title'), '');
  v_company := nullif(btrim(p_internship->>'company_name'), '');
  v_description := nullif(btrim(p_internship->>'description'), '');
  v_eligibility := nullif(btrim(p_internship->>'eligibility_notes'), '');
  v_source_url := nullif(btrim(p_internship->>'source_url'), '');
  v_verification_details := nullif(btrim(p_internship->>'verification_details'), '');
  v_type := coalesce(nullif(p_internship->>'listing_type',''), 'Demo');
  v_status := coalesce(nullif(p_internship->>'listing_status',''), 'Draft');
  v_skill_ids := coalesce(p_skill_ids, '{}'::bigint[]);

  if v_title is null then
    raise exception 'Internship title is required';
  end if;

  if nullif(p_internship->>'career_path_id', '') is null then
    raise exception 'Career category is required';
  end if;

  begin
    v_career_id := (p_internship->>'career_path_id')::uuid;
  exception when invalid_text_representation then
    raise exception 'Career category ID is invalid';
  end;

  if not exists (
    select 1 from public.career_paths c
    where c.id = v_career_id and c.is_active = true
  ) then
    raise exception 'Selected career category is inactive or does not exist';
  end if;

  if v_type not in ('Demo','Real','Historical') then
    raise exception 'Invalid listing type';
  end if;

  if v_status not in ('Draft','Published','Archived') then
    raise exception 'Invalid listing status';
  end if;

  if nullif(p_internship->>'checked_at', '') is null then
    v_checked_at := null;
  else
    begin
      v_checked_at := (p_internship->>'checked_at')::timestamptz;
    exception when others then
      raise exception 'Source checked date is invalid';
    end;
  end if;

  if v_status = 'Published' and cardinality(v_skill_ids) = 0 then
    raise exception 'At least one technical skill is required before publishing';
  end if;

  if v_status = 'Published' and v_type = 'Real' then
    if v_source_url is null or v_source_url !~* '^https?://' then
      raise exception 'A valid HTTP or HTTPS source URL is required for a Real published opportunity';
    end if;
    if v_verification_details is null then
      raise exception 'Verification details are required for a Real published opportunity';
    end if;
    if v_checked_at is null then
      raise exception 'Source verification date is required for a Real published opportunity';
    end if;
  end if;

  if exists (
    select 1
    from unnest(v_skill_ids) as selected(skill_id)
    where selected.skill_id is null
       or not exists (
         select 1 from public.skills s
         where s.id = selected.skill_id and s.is_active = true
       )
  ) then
    raise exception 'One or more selected skills are inactive or do not exist';
  end if;

  if nullif(p_internship->>'id', '') is not null then
    begin
      v_id := (p_internship->>'id')::uuid;
    exception when invalid_text_representation then
      raise exception 'Internship ID is invalid';
    end;

    update public.internships
       set title = v_title,
           company_name = v_company,
           career_path_id = v_career_id,
           description = v_description,
           eligibility_notes = v_eligibility,
           source_url = v_source_url,
           verification_details = v_verification_details,
           checked_at = v_checked_at,
           listing_type = v_type,
           listing_status = v_status
     where id = v_id;

    get diagnostics v_rows = row_count;
    if v_rows = 0 then
      raise exception 'Internship not found';
    end if;
  else
    insert into public.internships (
      title, company_name, career_path_id, description,
      eligibility_notes, source_url, verification_details,
      checked_at, listing_type, listing_status
    )
    values (
      v_title, v_company, v_career_id, v_description,
      v_eligibility, v_source_url, v_verification_details,
      v_checked_at, v_type, v_status
    )
    returning id into v_id;
  end if;

  -- Replace the skill links atomically with the internship save.
  delete from public.internship_skills
  where internship_id = v_id;

  insert into public.internship_skills (internship_id, skill_id)
  select v_id, selected.skill_id
  from (
    select distinct unnest(v_skill_ids) as skill_id
  ) selected;

  return v_id;
end;
$function$;

create or replace function public.scp15_set_internship_status(
  p_internship_id uuid,
  p_listing_status text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_type text;
  v_source_url text;
  v_verification_details text;
  v_checked_at timestamptz;
begin
  if not public.is_scp_admin() then
    raise exception 'Administrator access required'
      using errcode = '42501';
  end if;

  if p_listing_status is null
     or p_listing_status not in ('Draft','Published','Archived') then
    raise exception 'Invalid listing status';
  end if;

  select i.listing_type, i.source_url, i.verification_details, i.checked_at
    into v_type, v_source_url, v_verification_details, v_checked_at
  from public.internships i
  where i.id = p_internship_id;

  if not found then
    raise exception 'Internship not found';
  end if;

  if p_listing_status = 'Published' then
    if not exists (
      select 1 from public.internship_skills x
      where x.internship_id = p_internship_id
    ) then
      raise exception 'At least one technical skill is required before publishing';
    end if;

    if v_type = 'Real' then
      if v_source_url is null or v_source_url !~* '^https?://' then
        raise exception 'A valid HTTP or HTTPS source URL is required for a Real published opportunity';
      end if;
      if v_verification_details is null then
        raise exception 'Verification details are required for a Real published opportunity';
      end if;
      if v_checked_at is null then
        raise exception 'Source verification date is required for a Real published opportunity';
      end if;
    end if;
  end if;

  update public.internships
  set listing_status = p_listing_status
  where id = p_internship_id;

  return p_internship_id;
end;
$function$;

revoke all on function public.scp15_save_internship(jsonb, bigint[]) from public, anon;
revoke all on function public.scp15_set_internship_status(uuid, text) from public, anon;
grant execute on function public.scp15_save_internship(jsonb, bigint[]) to authenticated;
grant execute on function public.scp15_set_internship_status(uuid, text) to authenticated;

commit;
