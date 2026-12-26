alter table public.rooms
  add column bed_type text,
  add column amenities text[] not null default '{}',
  add column gallery text[] not null default '{}';
