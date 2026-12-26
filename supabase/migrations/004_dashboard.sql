alter table public.rooms add column room_number text unique,
add column condition text not null default 'Ready' check(condition in ('Ready','Cleaning','Maintenance','Out of Service'));
alter table public.bookings drop constraint bookings_status_check,
add constraint bookings_status_check check(status in ('Pending','Confirmed','Checked In','Checked Out','Rejected','Cancelled'));
do $$
declare exclusion name;
begin
 select conname into strict exclusion from pg_constraint where conrelid='public.bookings'::regclass and contype='x';
 execute format('alter table public.bookings drop constraint %I',exclusion);
end $$;
alter table public.bookings add constraint active_stays exclude using gist
(room with =,daterange(arrival,departure,'[)') with &&)
where(status in ('Pending','Confirmed','Checked In'));
create unique index one_guest_party_per_room on public.bookings(room) where status='Checked In';
create policy desk_rooms on public.rooms for select to authenticated using(auth.jwt()->'app_metadata'->>'role'='receptionist');
create policy desk_bookings on public.bookings for select to authenticated using(auth.jwt()->'app_metadata'->>'role'='receptionist');
create policy desk_actions on public.bookings for update to authenticated using(auth.jwt()->'app_metadata'->>'role'='receptionist') with check(auth.jwt()->'app_metadata'->>'role'='receptionist');

create function public.set_readiness(rid uuid, readiness text) returns void language plpgsql security definer set search_path='' as $$
begin
 if coalesce(auth.jwt()->'app_metadata'->>'role','') not in ('admin','receptionist') then raise exception 'Staff only'; end if;
 update public.rooms set condition=readiness where id=rid and condition in ('Ready','Cleaning') and readiness in ('Ready','Cleaning');
 if not found then raise exception 'An administrator must change maintenance status'; end if;
end $$;
revoke all on function public.set_readiness(uuid,text) from public;
grant execute on function public.set_readiness(uuid,text) to authenticated;

create or replace function public.available(a date,d date,g integer) returns setof public.rooms language sql security definer set search_path='' as $$
 select * from public.rooms r where published and capacity>=g and g>0 and d>a and a>=(now() at time zone 'Africa/Addis_Ababa')::date
 and (condition='Ready' or (condition='Cleaning' and a>(now() at time zone 'Africa/Addis_Ababa')::date))
 and not exists(select from public.bookings b where b.room=r.id and b.status in ('Pending','Confirmed','Checked In') and b.arrival<d and b.departure>a)
$$;

create function public.guard_stay() returns trigger language plpgsql security definer set search_path='' as $$
declare unit public.rooms; day_local date := (now() at time zone 'Africa/Addis_Ababa')::date;
begin
 select * into strict unit from public.rooms where id=new.room for update;
 if tg_op='UPDATE' then
   if not ((old.status='Pending' and new.status in ('Confirmed','Rejected')) or
           (old.status='Confirmed' and new.status in ('Checked In','Cancelled')) or
           (old.status='Checked In' and new.status='Checked Out')) then raise exception 'Invalid booking transition'; end if;
   if new.status='Checked Out' and unit.condition='Ready' then
     update public.rooms set condition='Cleaning' where id=new.room;
   end if;
 end if;
 if new.status in ('Confirmed','Pending','Checked In') and
 (not unit.published or unit.capacity<new.guests or unit.condition in ('Maintenance','Out of Service')
 or (unit.condition='Cleaning' and new.arrival<=day_local) or new.departure<=day_local
 or (new.status='Checked In' and new.arrival>day_local)) then raise exception 'Room unavailable for this stay'; end if;
 return new;
end $$;
create trigger validate_stay before insert or update of status on public.bookings for each row execute function public.guard_stay();
