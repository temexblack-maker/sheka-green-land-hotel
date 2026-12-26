create sequence public.booking_numbers;
alter table public.bookings add column booking_id text;
update public.bookings set booking_id = 'SGL-' ||
  to_char(created_at at time zone 'Africa/Addis_Ababa','YYYY') || '-' ||
  lpad(n::text, greatest(5,length(n::text)), '0')
from (select reference as rid,nextval('public.booking_numbers') as n from public.bookings) ids
where reference=ids.rid;
alter table public.bookings alter column booking_id set not null,
  add constraint unique_booking_id unique(booking_id);

create function public.assign_booking_id() returns trigger language plpgsql set search_path='' as $$
declare num text := nextval('public.booking_numbers')::text;
begin
  new.booking_id := 'SGL-' || to_char(now() at time zone 'Africa/Addis_Ababa','YYYY')
    || '-' || lpad(num,greatest(5,length(num)),'0');
  return new;
end $$;
create trigger set_booking_id before insert on public.bookings
for each row execute function public.assign_booking_id();

create function public.reserve_with_receipt(rid uuid,a date,d date,g integer,n text,p text,e text,q text,rate integer)
returns text language plpgsql security definer set search_path='' as $$
declare ref uuid;
begin
  ref := public.reserve(rid,a,d,g,n,p,e,q,rate);
  return (select booking_id from public.bookings where reference=ref);
end $$;
revoke all on function public.reserve_with_receipt(uuid,date,date,int,text,text,text,text,int) from public;
grant execute on function public.reserve_with_receipt(uuid,date,date,int,text,text,text,text,int) to anon,authenticated;
