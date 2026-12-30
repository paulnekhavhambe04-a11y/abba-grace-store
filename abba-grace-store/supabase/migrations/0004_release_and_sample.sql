-- Coming soon countdown and free sample PDFs.
alter table public.books add column if not exists release_at timestamptz;
alter table public.books add column if not exists sample_path text; -- file in PUBLIC bucket 'samples'

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('samples', 'samples', true, 10485760, array['application/pdf'])
on conflict (id) do nothing;

drop policy if exists "admin manages samples" on storage.objects;
create policy "admin manages samples" on storage.objects for all
  using (bucket_id = 'samples' and public.is_admin()) with check (bucket_id = 'samples' and public.is_admin());
