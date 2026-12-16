-- SMART CAREERPATH - SCP-15
-- Run this file in Supabase SQL Editor.
-- Review existing skills table before applying if it already exists.

create extension if not exists pgcrypto;

-- Career categories
create table if not exists public.career_categories (
    id uuid primary key default gen_random_uuid(),
    name text not null unique,
    description text,
    is_active boolean not null default true,
    created_at timestamptz not null default now()
);

-- Create skills only if it does not already exist.
-- Existing skills table is preserved.
create table if not exists public.skills (
    id uuid primary key default gen_random_uuid(),
    name text not null unique,
    description text,
    created_at timestamptz not null default now()
);

-- Internship opportunities
create table if not exists public.internships (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    organization text not null,
    career_category_id uuid not null
        references public.career_categories(id),
    description text not null,
    location text,
    listing_type text not null default 'Demo'
        check (listing_type in ('Demo','Real','Historical')),
    publication_status text not null default 'Draft'
        check (publication_status in ('Draft','Published','Archived')),
    source_url text,
    verification_details text,
    created_by uuid references auth.users(id),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- Internship and required skill relationship
create table if not exists public.internship_skills (
    internship_id uuid not null
        references public.internships(id) on delete cascade,
    skill_id uuid not null
        references public.skills(id),
    primary key (internship_id, skill_id)
);

create index if not exists idx_internships_status
    on public.internships(publication_status);

create index if not exists idx_internships_category
    on public.internships(career_category_id);

-- Admin authorization helper.
-- Admin role is read from the existing profiles table.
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

-- Enable RLS
alter table public.career_categories enable row level security;
alter table public.skills enable row level security;
alter table public.internships enable row level security;
alter table public.internship_skills enable row level security;

-- Categories: authenticated users can read active categories.
drop policy if exists "SCP categories read" on public.career_categories;
create policy "SCP categories read"
on public.career_categories
for select to authenticated
using (is_active = true or public.is_scp_admin());

drop policy if exists "SCP categories admin manage" on public.career_categories;
create policy "SCP categories admin manage"
on public.career_categories
for all to authenticated
using (public.is_scp_admin())
with check (public.is_scp_admin());

-- Skills: authenticated users can read; only Admin can manage.
drop policy if exists "SCP skills read" on public.skills;
create policy "SCP skills read"
on public.skills
for select to authenticated
using (true);

drop policy if exists "SCP skills admin manage" on public.skills;
create policy "SCP skills admin manage"
on public.skills
for all to authenticated
using (public.is_scp_admin())
with check (public.is_scp_admin());

-- Internship: Admin can manage all records.
-- Students can only read Published records.
drop policy if exists "SCP internship admin manage" on public.internships;
create policy "SCP internship admin manage"
on public.internships
for all to authenticated
using (public.is_scp_admin())
with check (public.is_scp_admin());

drop policy if exists "SCP internship students published read" on public.internships;
create policy "SCP internship students published read"
on public.internships
for select to authenticated
using (
    publication_status = 'Published'
    and not public.is_scp_admin()
);

-- Internship skills: Admin manages all associations.
-- Students can read skills belonging to Published internships.
drop policy if exists "SCP internship skills admin manage" on public.internship_skills;
create policy "SCP internship skills admin manage"
on public.internship_skills
for all to authenticated
using (public.is_scp_admin())
with check (public.is_scp_admin());

drop policy if exists "SCP internship skills published read" on public.internship_skills;
create policy "SCP internship skills published read"
on public.internship_skills
for select to authenticated
using (
    exists (
        select 1
        from public.internships i
        where i.id = internship_skills.internship_id
          and i.publication_status = 'Published'
    )
);

-- Updated timestamp trigger
create or replace function public.scp15_update_timestamp()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists scp15_internship_updated_at on public.internships;

create trigger scp15_internship_updated_at
before update on public.internships
for each row execute function public.scp15_update_timestamp();

-- Starter categories. Existing names are not duplicated.
insert into public.career_categories (name, description)
values
    ('Frontend Developer', 'Frontend development career path'),
    ('UI/UX Designer', 'User interface and user experience design'),
    ('QA Engineer', 'Software quality assurance and testing')
on conflict (name) do nothing;

-- Starter skills. Existing names are not duplicated.
insert into public.skills (name)
values
    ('HTML'),
    ('CSS'),
    ('JavaScript'),
    ('React'),
    ('Figma'),
    ('UI Design'),
    ('UX Research'),
    ('Manual Testing'),
    ('Automation Testing'),
    ('Selenium'),
    ('Java'),
    ('SQL'),
    ('Git'),
    ('API Testing')
on conflict (name) do nothing;

-- NOTE:
-- Create or promote your authorized administrator separately.
-- Do not make every user an Admin.
-- Example for your own authorized account:
-- update public.profiles
-- set role = 'admin'
-- where id = 'YOUR_AUTH_USER_UUID';
