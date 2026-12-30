-- FindIt schema. Run ONCE in the Supabase SQL Editor of a new project.
begin;

-- ---------- Tables ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 80),
  phone text not null default '' check (char_length(phone) <= 20),
  role text not null default 'user' check (role in ('user', 'admin')),
  is_blocked boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  type text not null check (type in ('lost', 'found')),
  title text not null check (char_length(title) between 3 and 100),
  category text not null check (category in ('Electronics','ID & Cards','Keys','Bags','Books & Notes','Clothing','Accessories','Other')),
  description text not null check (char_length(description) between 10 and 1000),
  location text not null check (char_length(location) between 2 and 150),
  event_date date not null check (event_date <= current_date + 1),
  image_path text,
  status text not null default 'open' check (status in ('open', 'resolved', 'removed')),
  created_at timestamptz not null default now()
);

-- Secret identifying details live apart from the public listing.
create table public.item_private (
  item_id uuid primary key references public.items (id) on delete cascade,
  details text not null check (char_length(details) between 1 and 1000)
);

create table public.claims (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  claimant_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  message text not null check (char_length(message) between 10 and 1000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'disputed')),
  decision_note text not null default '' check (char_length(decision_note) <= 500),
  dispute_reason text not null default '' check (char_length(dispute_reason) <= 500),
  disputed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (item_id, claimant_id)
);

create index on public.items (type, status, created_at desc);
create index on public.items (owner_id);
create index on public.claims (claimant_id);
create index on public.claims (status);

-- ---------- Helpers (security definer avoids recursive RLS) ----------
create function public.can_act() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and not is_blocked)
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and not is_blocked)
$$;

create function public.is_item_owner(p_item uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from items where id = p_item and owner_id = auth.uid())
$$;

-- Create a profile for every new account. Role is never taken from user input.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 80));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- Privileges: allow only the columns the app needs ----------
revoke all on public.profiles, public.items, public.item_private, public.claims from anon, authenticated;
grant select on public.items to anon, authenticated;
grant insert (type, title, category, description, location, event_date, image_path) on public.items to authenticated;
grant update (status), delete on public.items to authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
grant select, insert on public.item_private to authenticated;
grant select on public.claims to authenticated;
grant insert (item_id, message) on public.claims to authenticated;

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.item_private enable row level security;
alter table public.claims enable row level security;

create policy "read own profile or admin" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "update own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "read visible items" on public.items for select to anon, authenticated
  using (status <> 'removed' or owner_id = auth.uid() or public.is_admin());
create policy "post own items" on public.items for insert to authenticated
  with check (owner_id = auth.uid() and status = 'open' and public.can_act()
    and (image_path is null or split_part(image_path, '/', 1) = auth.uid()::text));
create policy "owner changes status" on public.items for update to authenticated
  using (owner_id = auth.uid() and status <> 'removed' and public.can_act())
  with check (owner_id = auth.uid() and status in ('open', 'resolved'));
create policy "owner or admin deletes" on public.items for delete to authenticated
  using (public.is_admin() or (
    owner_id = auth.uid() and status <> 'removed' and public.can_act()
    and not exists (select 1 from public.claims c where c.item_id = items.id and c.status = 'disputed')));

create policy "owner or admin reads secret" on public.item_private for select to authenticated
  using (public.is_item_owner(item_id) or public.is_admin());
create policy "owner adds secret" on public.item_private for insert to authenticated
  with check (public.is_item_owner(item_id) and public.can_act());

create policy "parties read claims" on public.claims for select to authenticated
  using (claimant_id = auth.uid() or public.is_item_owner(item_id) or public.is_admin());
create policy "claim someone else's open item" on public.claims for insert to authenticated
  with check (claimant_id = auth.uid() and status = 'pending' and public.can_act()
    and exists (select 1 from public.items i where i.id = item_id and i.status = 'open' and i.owner_id <> auth.uid()));
-- No update/delete policy on claims: changes go through the functions below.

-- ---------- Actions ----------
create function public.create_item(
  p_type text, p_title text, p_category text, p_description text,
  p_location text, p_event_date date, p_image_path text, p_private text
) returns uuid
language plpgsql security invoker set search_path = public as $$
declare v_id uuid;
begin
  insert into items (type, title, category, description, location, event_date, image_path)
  values (p_type, p_title, p_category, p_description, p_location, p_event_date, p_image_path)
  returning id into v_id;
  insert into item_private (item_id, details) values (v_id, p_private);
  return v_id;
end $$;

create function public.review_claim(p_claim uuid, p_approve boolean, p_note text default '') returns void
language plpgsql security definer set search_path = public as $$
declare v_claim claims; v_item items; v_admin boolean := is_admin();
begin
  if not can_act() then raise exception 'Your account cannot do this'; end if;
  select * into v_claim from claims where id = p_claim;
  if not found then raise exception 'Claim not found'; end if;
  -- Lock the listing so two approvals cannot happen at once.
  select * into v_item from items where id = v_claim.item_id for update;
  select * into v_claim from claims where id = p_claim for update;

  if not v_admin and v_item.owner_id <> auth.uid() then raise exception 'Not allowed'; end if;
  if v_claim.claimant_id = auth.uid() then raise exception 'You cannot review your own claim'; end if;
  if v_claim.status not in ('pending', 'disputed') or (v_claim.status = 'disputed' and not v_admin) then
    raise exception 'This claim is not awaiting your review';
  end if;

  if p_approve then
    if v_item.status = 'removed' then raise exception 'This listing was removed'; end if;
    if not v_admin and (v_item.status <> 'open'
       or exists (select 1 from claims where item_id = v_item.id and status = 'disputed')) then
      raise exception 'Reopen the listing first. If a claim is disputed, an admin must decide.';
    end if;
    update claims set status = 'rejected', decision_note = 'Another claim was approved'
      where item_id = v_item.id and id <> p_claim and status in ('pending', 'approved');
    update items set status = 'resolved' where id = v_item.id;
  end if;

  update claims set status = case when p_approve then 'approved' else 'rejected' end,
    decision_note = left(coalesce(p_note, ''), 500)
    where id = p_claim;
end $$;

create function public.dispute_claim(p_claim uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not can_act() then raise exception 'Your account cannot do this'; end if;
  if char_length(trim(coalesce(p_reason, ''))) < 10 then raise exception 'Give a reason of at least 10 characters'; end if;
  update claims c set status = 'disputed', dispute_reason = left(p_reason, 500), disputed_at = now()
    where c.id = p_claim and c.claimant_id = auth.uid() and c.status = 'rejected' and c.disputed_at is null
      and exists (select 1 from items i where i.id = c.item_id and i.status <> 'removed');
  if not found then raise exception 'This claim cannot be disputed'; end if;
end $$;

-- Contact details are released only for approved claims, only to the people involved.
create function public.claim_contacts(p_claim uuid)
returns table (party text, full_name text, email text, phone text)
language plpgsql stable security definer set search_path = public as $$
declare v_claimant uuid; v_owner uuid;
begin
  select c.claimant_id, i.owner_id into v_claimant, v_owner
    from claims c join items i on i.id = c.item_id
    where c.id = p_claim and c.status = 'approved';
  if not found or not can_act() or not (auth.uid() in (v_claimant, v_owner) or is_admin()) then
    raise exception 'Contact details are not available';
  end if;
  return query
    select case when p.id = v_owner then 'Posted by' else 'Claimant' end, p.full_name, u.email::text, p.phone
    from profiles p join auth.users u on u.id = p.id
    where p.id in (v_claimant, v_owner);
end $$;

create function public.admin_set_item_status(p_item uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  update items set status = p_status where id = p_item;
end $$;

create function public.admin_set_blocked(p_user uuid, p_blocked boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  update profiles set is_blocked = p_blocked where id = p_user and role <> 'admin';
end $$;

-- Signed-out visitors may not call the actions.
revoke execute on function
  public.create_item(text, text, text, text, text, date, text, text),
  public.review_claim(uuid, boolean, text), public.dispute_claim(uuid, text),
  public.claim_contacts(uuid), public.admin_set_item_status(uuid, text),
  public.admin_set_blocked(uuid, boolean)
from public, anon;
grant execute on function
  public.create_item(text, text, text, text, text, date, text, text),
  public.review_claim(uuid, boolean, text), public.dispute_claim(uuid, text),
  public.claim_contacts(uuid), public.admin_set_item_status(uuid, text),
  public.admin_set_blocked(uuid, boolean)
to authenticated;

-- ---------- Storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('item-images', 'item-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'item-images' and (storage.foldername(name))[1] = auth.uid()::text and public.can_act());
create policy "see own files or admin" on storage.objects for select to authenticated
  using (bucket_id = 'item-images' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "delete own files or admin" on storage.objects for delete to authenticated
  using (bucket_id = 'item-images' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

commit;

-- ---------- Make yourself admin (run separately, after signing up) ----------
-- update public.profiles set role = 'admin'
-- where id = (select id from auth.users where email = 'you@example.com');
