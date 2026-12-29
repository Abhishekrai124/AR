-- Run once in Supabase Dashboard > SQL Editor to enable extended profile visibility & social links.
alter table public.profiles add column if not exists privacy text not null default 'public' check (privacy in ('public', 'private'));
alter table public.profiles add column if not exists social_links jsonb not null default '{}'::jsonb;
alter table public.profiles add column if not exists show_bio_public boolean not null default true;
alter table public.profiles add column if not exists show_socials_public boolean not null default true;

-- Allow anyone to read public profiles (while private profiles remain readable by signed-in users)
drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
create policy "Public profiles are viewable by everyone"
  on public.profiles for select
  using (privacy = 'public' or auth.uid()::text = id or auth.role() = 'authenticated');
