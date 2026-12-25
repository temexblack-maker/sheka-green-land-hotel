create extension if not exists btree_gist;
create table public.rooms(
 id uuid primary key default gen_random_uuid(), name text not null, price integer not null check(price>0),
 capacity integer not null check(capacity>0), photo text not null, description text not null, published boolean default true not null);
create table public.bookings(
 reference uuid primary key default gen_random_uuid(), room uuid not null references public.rooms,
 arrival date not null, departure date not null check(departure>arrival), guests int not null check(guests>0),
 customer varchar(120) not null check(length(trim(customer))>0), phone varchar(40) not null check(length(trim(phone))>=7),
 email varchar(254), requests varchar(1000), total bigint not null,
 status text default 'Pending' not null check(status in ('Pending','Confirmed','Rejected','Cancelled')),
 created_at timestamptz default now(),
 exclude using gist(room with =, daterange(arrival,departure,'[)') with &&) where(status in ('Pending','Confirmed')));
alter table public.rooms enable row level security;
alter table public.bookings enable row level security;
revoke all on public.rooms,public.bookings from public,anon,authenticated;
grant select on public.rooms to anon,authenticated;
grant insert,update on public.rooms to authenticated;
grant select,update(status) on public.bookings to authenticated;
create policy published on public.rooms for select using(published);
create policy manage on public.rooms for all to authenticated using((auth.jwt()->'app_metadata'->>'role')='admin') with check((auth.jwt()->'app_metadata'->>'role')='admin');
create policy staff on public.bookings for all to authenticated using((auth.jwt()->'app_metadata'->>'role')='admin') with check((auth.jwt()->'app_metadata'->>'role')='admin');

create function public.available(a date,d date,g integer) returns setof public.rooms language sql security definer set search_path='' as $$
 select * from public.rooms r where published and capacity>=g and g>0 and d>a and a>=(now() at time zone 'Africa/Addis_Ababa')::date
 and not exists(select from public.bookings b where b.room=r.id and b.status in ('Pending','Confirmed') and b.arrival<d and b.departure>a)
$$;
create function public.reserve(rid uuid,a date,d date,g integer,n text,p text,e text,q text,rate integer) returns uuid language plpgsql security definer set search_path='' as $$
declare ref uuid; cost integer;
begin
 select price into cost from public.rooms where id=rid and published and capacity>=g for update;
 if cost is null or cost is distinct from rate or a<(now() at time zone 'Africa/Addis_Ababa')::date then raise exception 'Check dates, capacity and current price'; end if;
 insert into public.bookings(room,arrival,departure,guests,customer,phone,email,requests,total)
 values(rid,a,d,g,n,p,e,q,cost::bigint*(d-a)) returning reference into ref;
 return ref;
end $$;
revoke execute on function public.available(date,date,int),public.reserve(uuid,date,date,int,text,text,text,text,int) from public;
grant execute on function public.available(date,date,int),public.reserve(uuid,date,date,int,text,text,text,text,int) to anon,authenticated;
