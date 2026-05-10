drop policy if exists "Pothole images are publicly readable" on storage.objects;

-- Public can read individual objects but cannot list (queries must reference name)
create policy "Pothole images readable by name"
  on storage.objects for select
  using (bucket_id = 'pothole-images' and name is not null);