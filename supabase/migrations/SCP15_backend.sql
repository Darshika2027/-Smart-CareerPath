-- =====================================================
-- SMART CAREERPATH - SCP-15 BACKEND
-- Supabase PostgreSQL
-- Requires existing:
-- profiles(id, role), career_paths(id), skills(id)
-- =====================================================

create extension if not exists pgcrypto;

create table if not exists public.internships (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    company_name text,
    career_path_id uuid not null references public.career_paths(id),
    description text not null,
    eligibility_notes text,
    source_url text,
    checked_at date,
    listing_type text not null default 'Demo'
        check (listing_type in ('Demo','Real','Historical')),
    listing_status text not null default 'Draft'
        check (listing_status in ('Draft','Published','Archived')),
    created_by uuid references auth.users(id),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.internship_skills (
    internship_id uuid not null
        references public.internships(id) on delete cascade,
    skill_id uuid not null
        references public.skills(id),
    primary key (internship_id, skill_id)
);

create index if not exists idx_internships_status
    on public.internships(listing_status);

create index if not exists idx_internships_career
    on public.internships(career_path_id);

create index if not exists idx_internship_skills_skill
    on public.internship_skills(skill_id);

-- Admin authorization helper
create or replace function public.is_scp_admin()
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
    select exists (
        select 1
        from public.profiles p
        where p.id = (select auth.uid())
          and lower(p.role) = 'admin'
    );
$$;

revoke all on function public.is_scp_admin() from public;
grant execute on function public.is_scp_admin() to authenticated;

alter table public.internships enable row level security;
alter table public.internship_skills enable row level security;

drop policy if exists "SCP15 read internships" on public.internships;
create policy "SCP15 read internships"
on public.internships
for select
to authenticated
using (
    listing_status = 'Published'
    or public.is_scp_admin()
);

drop policy if exists "SCP15 admin insert internships" on public.internships;
create policy "SCP15 admin insert internships"
on public.internships
for insert
to authenticated
with check (
    public.is_scp_admin()
    and created_by = (select auth.uid())
);

drop policy if exists "SCP15 admin update internships" on public.internships;
create policy "SCP15 admin update internships"
on public.internships
for update
to authenticated
using (public.is_scp_admin())
with check (public.is_scp_admin());

drop policy if exists "SCP15 admin delete internships" on public.internships;
create policy "SCP15 admin delete internships"
on public.internships
for delete
to authenticated
using (public.is_scp_admin());

drop policy if exists "SCP15 read internship skills" on public.internship_skills;
create policy "SCP15 read internship skills"
on public.internship_skills
for select
to authenticated
using (
    exists (
        select 1 from public.internships i
        where i.id = internship_id
          and (
              i.listing_status = 'Published'
              or public.is_scp_admin()
          )
    )
);

drop policy if exists "SCP15 admin manage internship skills" on public.internship_skills;
create policy "SCP15 admin manage internship skills"
on public.internship_skills
for all
to authenticated
using (public.is_scp_admin())
with check (public.is_scp_admin());

-- Atomic save: internship + skills in one transaction
create or replace function public.scp15_save_internship(
    p_internship jsonb,
    p_skill_ids uuid[]
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
    v_id uuid;
    v_status text;
    v_type text;
begin
    if not public.is_scp_admin() then
        raise exception 'Administrator access required';
    end if;

    v_status := coalesce(p_internship->>'listing_status', 'Draft');
    v_type := coalesce(p_internship->>'listing_type', 'Demo');

    if nullif(trim(p_internship->>'title'), '') is null then
        raise exception 'Internship title is required';
    end if;

    if nullif(trim(p_internship->>'company_name'), '') is null then
        raise exception 'Organization is required';
    end if;

    if nullif(trim(p_internship->>'description'), '') is null then
        raise exception 'Description is required';
    end if;

    if v_status not in ('Draft','Published','Archived') then
        raise exception 'Invalid publication status';
    end if;

    if v_type not in ('Demo','Real','Historical') then
        raise exception 'Invalid listing type';
    end if;

    if v_status = 'Published' and coalesce(cardinality(p_skill_ids), 0) = 0 then
        raise exception 'At least one skill is required before publishing';
    end if;

    if v_type = 'Real' and v_status = 'Published'
       and (
          nullif(trim(p_internship->>'source_url'), '') is null
          or nullif(trim(p_internship->>'eligibility_notes'), '') is null
       )
    then
        raise exception 'Real published listings require source and verification details';
    end if;

    if p_internship ? 'id' and nullif(p_internship->>'id','') is not null then
        v_id := (p_internship->>'id')::uuid;

        update public.internships
        set
            title = trim(p_internship->>'title'),
            company_name = trim(p_internship->>'company_name'),
            career_path_id = (p_internship->>'career_path_id')::uuid,
            description = p_internship->>'description',
            eligibility_notes = p_internship->>'eligibility_notes',
            source_url = p_internship->>'source_url',
            checked_at = nullif(p_internship->>'checked_at','')::date,
            listing_type = v_type,
            listing_status = v_status,
            updated_at = now()
        where id = v_id;

        if not found then
            raise exception 'Internship not found';
        end if;
    else
        insert into public.internships (
            title, company_name, career_path_id,
            description, eligibility_notes, source_url,
            checked_at, listing_type, listing_status, created_by
        )
        values (
            trim(p_internship->>'title'),
            trim(p_internship->>'company_name'),
            (p_internship->>'career_path_id')::uuid,
            p_internship->>'description',
            p_internship->>'eligibility_notes',
            p_internship->>'source_url',
            nullif(p_internship->>'checked_at','')::date,
            v_type,
            v_status,
            auth.uid()
        )
        returning id into v_id;
    end if;

    delete from public.internship_skills
    where internship_id = v_id;

    if coalesce(cardinality(p_skill_ids), 0) > 0 then
        insert into public.internship_skills (internship_id, skill_id)
        select v_id, s
        from (
            select distinct unnest(p_skill_ids) as s
        ) selected_skills;
    end if;

    return v_id;
end;
$$;

grant execute on function public.scp15_save_internship(jsonb, uuid[])
to authenticated;

-- Update status without deleting records
create or replace function public.scp15_set_internship_status(
    p_id uuid,
    p_status text
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
    if not public.is_scp_admin() then
        raise exception 'Administrator access required';
    end if;

    if p_status not in ('Draft','Published','Archived') then
        raise exception 'Invalid status';
    end if;

    if p_status = 'Published' then
        if not exists (
            select 1 from public.internship_skills
            where internship_id = p_id
        ) then
            raise exception 'At least one skill is required before publishing';
        end if;

        if exists (
            select 1 from public.internships
            where id = p_id
              and listing_type = 'Real'
              and (
                nullif(trim(source_url),'') is null
                or nullif(trim(eligibility_notes),'') is null
              )
        ) then
            raise exception 'Real published listings require source and verification details';
        end if;
    end if;

    update public.internships
    set listing_status = p_status,
        updated_at = now()
    where id = p_id;

    if not found then
        raise exception 'Internship not found';
    end if;
end;
$$;

grant execute on function public.scp15_set_internship_status(uuid, text)
to authenticated;
