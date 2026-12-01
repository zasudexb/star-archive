-- STAR ARCHIVE: Supabase database + storage setup
-- Run this file in Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('vertical','horizontal','gameplay','livephoto','photos','livestream')),
  description text,
  file_path text not null,
  file_name text not null,
  mime_type text,
  size_bytes bigint,
  uploader_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

alter table public.assets enable row level security;

-- Visitors can only see approved assets.
create policy "Anyone can view approved assets" on public.assets
for select using (status = 'approved' or auth.uid() = uploader_id);

-- Signed-in users can submit assets; new submissions are always pending.
create policy "Signed-in users can submit assets" on public.assets
for insert to authenticated
with check (auth.uid() = uploader_id and status = 'pending');

create policy "Owners can update their pending assets" on public.assets
for update to authenticated
using (auth.uid() = uploader_id and status = 'pending')
with check (auth.uid() = uploader_id and status = 'pending');

create policy "Owners can delete their own assets" on public.assets
for delete to authenticated using (auth.uid() = uploader_id);

-- Public bucket allows public previews only after the database approves a record.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'fan-assets', 'fan-assets', false, 262144000,
  array['image/jpeg','image/png','image/webp','image/heic','image/heif','video/mp4','video/quicktime','video/webm','application/zip','application/octet-stream']
)
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "Authenticated users upload into own folder" on storage.objects
for insert to authenticated
with check (bucket_id = 'fan-assets' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Visitors read approved assets and owners read own files" on storage.objects
for select to anon, authenticated
using (
  bucket_id = 'fan-assets' and (
    exists (
      select 1 from public.assets a
      where a.file_path = name and a.status = 'approved'
    )
    or (auth.uid() is not null and (storage.foldername(name))[1] = auth.uid()::text)
  )
);

create policy "Owners delete own files" on storage.objects
for delete to authenticated
using (bucket_id = 'fan-assets' and (storage.foldername(name))[1] = auth.uid()::text);

-- Admin moderation: set status='approved' or 'rejected' from Supabase dashboard.
-- Do not expose the service_role key in browser code.
