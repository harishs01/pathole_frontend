-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create policy "Profiles are viewable by owner"
  on public.profiles for select
  using (auth.uid() = id);
create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);
create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'phone'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- updated_at trigger function
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Complaints
create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  image_path text not null,
  image_url text not null,
  latitude double precision,
  longitude double precision,
  address text,
  detection_result text not null default 'pending', -- 'pothole', 'no_pothole', 'pending'
  detection_confidence numeric,
  detection_description text,
  complaint_id text,
  status text not null default 'pending', -- 'pending','submitted','failed'
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.complaints enable row level security;

create policy "Users view own complaints"
  on public.complaints for select using (auth.uid() = user_id);
create policy "Users insert own complaints"
  on public.complaints for insert with check (auth.uid() = user_id);
create policy "Users update own complaints"
  on public.complaints for update using (auth.uid() = user_id);
create policy "Users delete own complaints"
  on public.complaints for delete using (auth.uid() = user_id);

create trigger complaints_updated_at
  before update on public.complaints
  for each row execute function public.set_updated_at();

create index complaints_user_id_idx on public.complaints(user_id);
create index complaints_created_at_idx on public.complaints(created_at desc);

-- Storage bucket for pothole images (public read for easy display)
insert into storage.buckets (id, name, public)
values ('pothole-images', 'pothole-images', true);

create policy "Pothole images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'pothole-images');

create policy "Authenticated users can upload pothole images"
  on storage.objects for insert
  with check (
    bucket_id = 'pothole-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can update own pothole images"
  on storage.objects for update
  using (
    bucket_id = 'pothole-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can delete own pothole images"
  on storage.objects for delete
  using (
    bucket_id = 'pothole-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );