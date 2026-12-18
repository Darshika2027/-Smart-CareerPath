-- SCP-15 backend migration for the schema inspected on 2026-12-18.
-- Expected existing schema:
-- profiles(id uuid, role text), career_paths(id uuid, is_active boolean),
-- skills(id bigint, is_active boolean), internships(id uuid, title text,
-- company_name text, career_path_id uuid nullable, description text nullable,
-- eligibility_notes text nullable, source_url text nullable,
-- checked_at timestamptz nullable, listing_type text, listing_status text),
-- internship_skills(internship_id uuid, skill_id bigint).
-- This migration is intentionally archive-only: it creates NO DELETE policy.
-- Review and run only against the intended database after taking a backup.

begin;

-- Fail closed if the connected database does not match the inspected schema.
do $$
begin
  if to_regclass('public.profiles') is null
     or to_regclass('public.career_paths') is null
     or to_regclass('public.skills') is null
     or to_regclass('public.internships') is null
     or to_regclass('public.internship_skills') is null then
    raise exception 'SCP-15 preflight failed: one or more required tables are missing.';
  end if;

  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='id' and data_type='uuid')
     or not exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='role') then
    raise exception 'SCP-15 preflight failed: profiles(id uuid, role) does not match.';
  end if;

  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='career_paths' and column_name='id' and data_type='uuid')
     or not exists (select 1 from information_schema.columns where table_schema='public' and table_name='career_paths' and column_name='is_active' and data_type='boolean') then
    raise exception 'SCP-15 preflight failed: career_paths schema does not match.';
  end if;

  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='skills' and column_name='id' and data_type='bigint')
     or not exists (select 1 from information_schema.columns where table_schema='public' and table_name='skills' and column_name='is_active' and data_type='boolean') then
    raise exception 'SCP-15 preflight failed: skills.id must be bigint and skills.is_active boolean.';
  end if;

  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='internships' and column_name='career_path_id' and data_type='uuid')
     or not exists (select 1 from information_schema.columns where table_schema='public' and table_name='internships' and column_name='company_name')
     or not exists (select 1 from information_schema.columns where table_schema='public' and table_name='internships' and column_name='checked_at' and data_type='timestamp with time zone')
     or not exists (select 1 from information_schema.columns where table_schema='public' and table_name='internships' and column_name='listing_status') then
    raise exception 'SCP-15 preflight failed: internships schema does not match the inspected columns.';
  end if;

  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='internship_skills' and column_name='internship_id' and data_type='uuid')
     or not exists (select 1 from information_schema.columns where table_schema='public' and table_name='internship_skills' and column_name='skill_id' and data_type='bigint') then
    raise exception 'SCP-15 preflight failed: internship_skills must reference uuid internship_id and bigint skill_id.';
  end if;
end;
$$;

-- Protect profile roles from authenticated self-escalation.
-- Normal users can edit their own profile fields, but cannot assign
-- or change their own role. Trusted database administration remains
-- available through privileged SQL/service operations.

create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if auth.uid() is not null then

        if TG_OP = 'INSERT' then
            NEW.role := 'Student';

        elsif TG_OP = 'UPDATE'
          AND NEW.role IS DISTINCT FROM OLD.role then

            raise exception 'Profile role changes require privileged administration.'
                using errcode = '42501';

        end if;

    end if;

    return NEW;
end;
$$;

drop trigger if exists protect_profile_role_escalation
on public.profiles;

create trigger protect_profile_role_escalation
before insert or update of role
on public.profiles
for each row
execute function public.prevent_profile_role_escalation();

create or replace function public.is_scp_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and lower(btrim(coalesce(p.role, ''))) in ('admin', 'administrator')
  );
$$;

revoke all on function public.is_scp_admin() from public, anon;
grant execute on function public.is_scp_admin() to authenticated;

alter table public.internships enable row level security;
alter table public.internship_skills enable row level security;

-- Administrator write access. Students retain the existing published-only read policies.
drop policy if exists "SCP15 admin insert internships" on public.internships;
create policy "SCP15 admin insert internships"
on public.internships for insert to authenticated
with check (public.is_scp_admin());

drop policy if exists "SCP15 admin update internships" on public.internships;
create policy "SCP15 admin update internships"
on public.internships for update to authenticated
using (public.is_scp_admin())
with check (public.is_scp_admin());

-- Save internship + skill relationships atomically. No DELETE endpoint is exposed.
create or replace function public.scp15_save_internship(
  p_internship jsonb,
  p_skill_ids bigint[] default '{}'::bigint[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_career_id uuid;
  v_title text;
  v_company text;
  v_description text;
  v_eligibility text;
  v_source_url text;
  v_checked_at timestamptz;
  v_type text;
  v_status text;
  v_skill_ids bigint[];
  v_rows integer;
begin
  if not public.is_scp_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_internship is null or jsonb_typeof(p_internship) <> 'object' then
    raise exception 'Internship payload must be a JSON object';
  end if;

  v_title := nullif(btrim(p_internship->>'title'), '');
  v_company := nullif(btrim(p_internship->>'company_name'), '');
  v_description := nullif(btrim(p_internship->>'description'), '');
  v_eligibility := nullif(btrim(p_internship->>'eligibility_notes'), '');
  v_source_url := nullif(btrim(p_internship->>'source_url'), '');
  v_type := coalesce(p_internship->>'listing_type', 'Demo');
  v_status := coalesce(p_internship->>'listing_status', 'Draft');
  v_skill_ids := coalesce(p_skill_ids, '{}'::bigint[]);

  if v_title is null then raise exception 'Internship title is required'; end if;
  if nullif(p_internship->>'career_path_id', '') is null then raise exception 'Career category is required'; end if;
  v_career_id := (p_internship->>'career_path_id')::uuid;
  if not exists (select 1 from public.career_paths c where c.id = v_career_id and c.is_active = true) then
    raise exception 'Selected career category is not active or does not exist';
  end if;
  if v_type not in ('Demo', 'Real', 'Historical') then raise exception 'Invalid listing type'; end if;
  if v_status not in ('Draft', 'Published', 'Archived') then raise exception 'Invalid listing status'; end if;

  if nullif(p_internship->>'checked_at', '') is null then
    v_checked_at := null;
  else
    v_checked_at := (p_internship->>'checked_at')::timestamptz;
  end if;

  if v_status = 'Published' and cardinality(v_skill_ids) = 0 then
    raise exception 'At least one technical skill is required before publishing';
  end if;
  if v_status = 'Published' and v_type = 'Real' then
    if v_source_url is null or v_source_url !~* '^https?://' then
      raise exception 'A valid HTTP or HTTPS source URL is required for a Real published opportunity';
    end if;
    if v_checked_at is null then raise exception 'Source verification date is required for a Real published opportunity'; end if;
  end if;

  if exists (
    select 1 from unnest(v_skill_ids) as selected(skill_id)
    where selected.skill_id is null
       or not exists (select 1 from public.skills s where s.id = selected.skill_id and s.is_active = true)
  ) then
    raise exception 'One or more selected skills are inactive or do not exist';
  end if;

  if nullif(p_internship->>'id', '') is not null then
    v_id := (p_internship->>'id')::uuid;
    update public.internships
       set title = v_title,
           company_name = v_company,
           career_path_id = v_career_id,
           description = v_description,
           eligibility_notes = v_eligibility,
           source_url = v_source_url,
           checked_at = v_checked_at,
           listing_type = v_type,
           listing_status = v_status
     where id = v_id;
    get diagnostics v_rows = row_count;
    if v_rows = 0 then raise exception 'Internship not found'; end if;
  else
    insert into public.internships (
      title, company_name, career_path_id, description,
      eligibility_notes, source_url, checked_at, listing_type, listing_status
    ) values (
      v_title, v_company, v_career_id, v_description,
      v_eligibility, v_source_url, v_checked_at, v_type, v_status
    ) returning id into v_id;
  end if;

  delete from public.internship_skills where internship_id = v_id;
  insert into public.internship_skills (internship_id, skill_id)
  select v_id, selected.skill_id
    from (select distinct unnest(v_skill_ids) as skill_id) selected;

  return v_id;
end;
$$;

revoke all on function public.scp15_save_internship(jsonb, bigint[]) from public, anon;
grant execute on function public.scp15_save_internship(jsonb, bigint[]) to authenticated;

create or replace function public.scp15_set_internship_status(
  p_internship_id uuid,
  p_listing_status text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_type text;
  v_source_url text;
  v_checked_at timestamptz;
begin
  if not public.is_scp_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_listing_status not in ('Draft', 'Published', 'Archived') then
    raise exception 'Invalid listing status';
  end if;

  select i.listing_type, i.source_url, i.checked_at
    into v_type, v_source_url, v_checked_at
    from public.internships i
   where i.id = p_internship_id;
  if not found then raise exception 'Internship not found'; end if;

  if p_listing_status = 'Published' then
    if not exists (select 1 from public.internship_skills x where x.internship_id = p_internship_id) then
      raise exception 'At least one technical skill is required before publishing';
    end if;
    if v_type = 'Real' and (v_source_url is null or v_source_url !~* '^https?://' or v_checked_at is null) then
      raise exception 'A valid source URL and source verification date are required for a Real published opportunity';
    end if;
  end if;

  update public.internships
     set listing_status = p_listing_status
   where id = p_internship_id;
  return p_internship_id;
end;
$$;

revoke all on function public.scp15_set_internship_status(uuid, text) from public, anon;
grant execute on function public.scp15_set_internship_status(uuid, text) to authenticated;

commit;

