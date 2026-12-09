-- Run this once in your Supabase SQL Editor (https://supabase.com/dashboard -> SQL Editor)

-- 1. Create the table for Admin-uploaded official rule PDFs
create table if not exists public.rule_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'General GR',
  gr_number text,
  document_date text,
  file_name text not null,
  file_size bigint not null,
  page_count integer not null default 1,
  storage_path text not null unique,
  pages_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (public can read; only service_role writes via API)
alter table public.rule_documents enable row level security;

drop policy if exists "Allow public read of rule_documents" on public.rule_documents;
create policy "Allow public read of rule_documents"
  on public.rule_documents
  for select
  to anon, authenticated
  using (true);

-- 2. Create the public Storage bucket with a 50 MB per-file limit (Free Tier max)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'rules-pdfs',
  'rules-pdfs',
  true,
  52428800, -- 50 MB in bytes
  array['application/pdf']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 52428800,
  allowed_mime_types = array['application/pdf'];

-- Allow anyone to read/download PDFs from the rules-pdfs bucket
drop policy if exists "Public read access for rules-pdfs" on storage.objects;
create policy "Public read access for rules-pdfs"
  on storage.objects
  for select
  to public
  using (bucket_id = 'rules-pdfs');
