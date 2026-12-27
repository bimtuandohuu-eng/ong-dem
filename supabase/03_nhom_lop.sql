-- Ong Đêm, bước 3: nhóm lớp. Dán toàn bộ vào Supabase > SQL Editor > Run. Chạy lại nhiều lần không mất dữ liệu.
-- Cần chạy 01 trước. Nếu sau này chạy lại 01 thì phải chạy lại tệp này, vì 01 thu lại quyền gọi của mọi hàm.
-- Chỉ ba mẹ đưa bé vào nhóm được. Người mới phải có một phụ huynh trong nhóm duyệt. Trẻ không có chỗ gõ tin nhắn tự do.
begin;
create table if not exists public.classes (id uuid primary key default gen_random_uuid(), name text not null check (char_length(name) between 1 and 30), owner uuid references auth.users(id) on delete set null, made timestamptz not null default now());
create table if not exists public.members (
  kid uuid primary key references public.kids(id) on delete cascade, -- mỗi bé một nhóm lớp
  cls uuid not null references public.classes(id) on delete cascade,
  who text not null, active boolean not null default false, made timestamptz not null default now());
create index if not exists members_cls on public.members(cls);
create table if not exists public.class_codes (code text primary key, cls uuid not null unique references public.classes(id) on delete cascade, expires_at timestamptz not null);
create table if not exists public.posts (
  id bigint generated always as identity primary key, cls uuid not null references public.classes(id) on delete cascade,
  kid uuid not null references public.kids(id) on delete cascade, person uuid, label text, -- label: người lớn đăng thì ghi Ba, Mẹ...
  kind text not null check (kind in ('task', 'test', 'tt', 'adult')), data jsonb not null check (pg_column_size(data) < 8000), at timestamptz not null default now());
create index if not exists posts_cls on public.posts(cls, id);
create table if not exists public.marks (post bigint not null references public.posts(id) on delete cascade, kid uuid not null references public.kids(id) on delete cascade,
  st smallint not null default 0 check (st between 0 and 2), cheer smallint check (cheer between 0 and 3), primary key (post, kid)); -- st: 1 đã nhận, 2 đã xong
alter table public.classes enable row level security; alter table public.members enable row level security; alter table public.class_codes enable row level security;
alter table public.posts enable row level security; alter table public.marks enable row level security;
revoke all on public.classes, public.members, public.class_codes, public.posts, public.marks from public, anon, authenticated;

-- Nhóm của bé k nếu người gọi được phép và bé đã được duyệt vào nhóm
create or replace function public.class_of(k uuid, adult boolean) returns uuid language plpgsql stable security definer set search_path = '' as $$
declare c uuid; begin
  if not (public.is_guardian(k) or (not adult and public.is_device(k))) then raise exception 'no_access'; end if;
  select cls into c from public.members where kid = k and active; if c is null then raise exception 'no_class'; end if; return c;
end $$;

create or replace function public.class_new(k uuid, nm text) returns uuid language plpgsql security definer set search_path = '' as $$
declare c uuid; begin
  if not public.is_guardian(k) then raise exception 'no_access'; end if;
  if char_length(trim(nm)) not between 1 and 30 then raise exception 'bad_data'; end if;
  if exists (select 1 from public.members where kid = k) then raise exception 'in_class'; end if;
  insert into public.classes(name, owner) values (trim(nm), auth.uid()) returning id into c;
  insert into public.members(kid, cls, who, active) values (k, c, (select label from public.guardians where kid = k and person = auth.uid()), true); return c;
end $$;

-- Mã mời dùng được nhiều lần trong 7 ngày; fresh = true thì bỏ mã cũ
create or replace function public.class_code(k uuid, fresh boolean) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare g uuid := public.class_of(k, true); c text := ''; a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea := decode(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'hex'); i int := 0; n int; e timestamptz; begin
  perform 1 from public.classes where id = g for update;
  delete from public.class_codes where expires_at < now() + interval '1 day' or (fresh and cls = g);
  select code, expires_at into c, e from public.class_codes where cls = g; if c is not null then return jsonb_build_object('code', c, 'exp', e); end if; c := '';
  while char_length(c) < 6 and i < 32 loop
    n := get_byte(b, i); if i % 16 not in (6, 8) and n < 248 then c := c || substr(a, n % 31 + 1, 1); end if; i := i + 1;
  end loop;
  insert into public.class_codes values (c, g, now() + interval '7 days') returning expires_at into e; return jsonb_build_object('code', c, 'exp', e);
end $$;

create or replace function public.class_join(k uuid, c text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare g uuid; begin
  if not public.is_guardian(k) then raise exception 'no_access'; end if;
  if exists (select 1 from public.members where kid = k) then raise exception 'in_class'; end if;
  delete from public.tries where at < now() - interval '1 day';
  if (select count(*) from public.tries where person = auth.uid() and at > now() - interval '1 hour') >= 10 then return jsonb_build_object('error', 'slow_down'); end if;
  select cls into g from public.class_codes where code = upper(c) and expires_at > now() and exists (select 1 from public.members m where m.cls = class_codes.cls and m.active);
  if g is null then insert into public.tries(person) values (auth.uid()); return jsonb_build_object('error', 'bad_class_code'); end if;
  perform 1 from public.classes where id = g for update;
  if (select count(*) from public.members where cls = g) >= 60 then return jsonb_build_object('error', 'too_many'); end if;
  -- cùng một người lớn đưa bé thứ hai vào nhóm mình đang ở thì không cần chờ duyệt
  insert into public.members(kid, cls, who, active) values (k, g, (select label from public.guardians where kid = k and person = auth.uid()),
    exists (select 1 from public.members m join public.guardians p on p.kid = m.kid and p.person = auth.uid() and p.active where m.cls = g and m.active));
  return jsonb_build_object('name', (select name from public.classes where id = g));
end $$;

create or replace function public.class_ok(k uuid, m uuid) returns void language plpgsql security definer set search_path = '' as $$
declare g uuid := public.class_of(k, true); begin update public.members set active = true where kid = m and cls = g; end $$;

-- Người lập nhóm còn ở trong nhóm không
create or replace function public.class_led(g uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.classes c join public.members m on m.cls = c.id and m.active join public.guardians p on p.kid = m.kid and p.person = c.owner and p.active where c.id = g) $$;

-- Đưa bé của mình ra; từ chối người đang chờ; người lập nhóm (hoặc bất kỳ ai nếu người đó đã rời) đưa một bé khác ra
create or replace function public.class_out(k uuid, m uuid) returns void language plpgsql security definer set search_path = '' as $$
declare g uuid; begin
  if k = m then
    if not public.is_guardian(k) then raise exception 'no_access'; end if;
    select cls into g from public.members where kid = k;
  else
    g := public.class_of(k, true);
    if exists (select 1 from public.members where kid = m and cls = g and active) and public.class_led(g) and not exists (select 1 from public.classes where id = g and owner = auth.uid()) then raise exception 'no_access'; end if;
  end if;
  delete from public.members where kid = m and cls = g; if not found then return; end if;
  delete from public.posts where kid = m and cls = g; delete from public.marks where kid = m and post in (select id from public.posts where cls = g);
  if not exists (select 1 from public.members where cls = g and active) then delete from public.classes where id = g; end if;
end $$;

create or replace function public.class_post(k uuid, what text, d jsonb) returns bigint language plpgsql security definer set search_path = '' as $$
declare g uuid := public.class_of(k, false); r bigint; o jsonb; w text; begin
  if what = 'adult' then
    if not public.is_guardian(k) then raise exception 'no_access'; end if;
    if char_length(trim(d->>'t')) not between 1 and 200 or coalesce(d->>'due', '') !~ '^(\d{4}-\d\d-\d\d)?$' then raise exception 'bad_data'; end if;
    o := jsonb_build_object('t', trim(d->>'t'), 'due', coalesce(d->>'due', ''));
  elsif what in ('task', 'test') then
    if char_length(d->>'s') between 1 and 60 and char_length(coalesce(d->>'n', '')) <= 20 and char_length(coalesce(d->>'t', '')) between (case what when 'task' then 1 else 0 end) and 80 and d->>'due' ~ '^\d{4}-\d\d-\d\d$' and coalesce(d->>'min', '') ~ '^\d{1,2}$' then
      o := jsonb_build_object('s', d->>'s', 'n', coalesce(d->>'n', ''), 't', trim(coalesce(d->>'t', '')), 'due', d->>'due', 'min', least(60, greatest(5, (d->>'min')::int)));
    else raise exception 'bad_data'; end if;
  elsif what = 'tt' then
    if jsonb_typeof(d->'tt') is distinct from 'object' or jsonb_typeof(d->'times') is distinct from 'array' or jsonb_typeof(d->'custom') is distinct from 'array' then raise exception 'bad_data'; end if;
    o := jsonb_build_object('tt', d->'tt', 'times', d->'times', 'custom', d->'custom');
  else raise exception 'bad_data'; end if;
  perform 1 from public.classes where id = g for update;
  -- hai bạn cùng chia sẻ một bài thì chỉ giữ một
  if what in ('task', 'test') then select id into r from public.posts p where p.cls = g and p.kind = what and p.data->>'s' = o->>'s' and p.data->>'n' = o->>'n' and p.data->>'due' = o->>'due' and lower(p.data->>'t') = lower(o->>'t') limit 1; if r is not null then return r; end if; end if;
  if (select count(*) from public.posts where kid = k and at > now() - interval '1 day') >= 20 then raise exception 'too_many'; end if;
  if what = 'tt' then delete from public.posts where cls = g and kind = 'tt'; end if;
  delete from public.posts where cls = g and at < now() - interval '60 days' and kind <> 'tt';
  if public.is_guardian(k) then select label into w from public.guardians where kid = k and person = auth.uid(); end if;
  insert into public.posts(cls, kid, person, label, kind, data) values (g, k, auth.uid(), w, what, o) returning id into r; return r;
end $$;

-- Gỡ: bé gỡ bài mình đăng, phụ huynh trong nhóm gỡ được mọi bài
create or replace function public.class_unpost(k uuid, p bigint) returns void language plpgsql security definer set search_path = '' as $$
declare g uuid := public.class_of(k, false); begin delete from public.posts where id = p and cls = g and (person = auth.uid() or public.is_guardian(k)); if not found then raise exception 'no_access'; end if; end $$;

-- Máy của bé báo đã nhận hay đã xong, và gửi một câu soạn sẵn (số thứ tự câu, không phải chữ)
create or replace function public.class_mark(k uuid, p bigint, state int, say int) returns void language plpgsql security definer set search_path = '' as $$
declare g uuid := public.class_of(k, false); begin
  if not public.is_device(k) then raise exception 'no_access'; end if;
  if not exists (select 1 from public.posts where id = p and cls = g and kind in ('task', 'test')) then return; end if; -- bài đã bị gỡ
  insert into public.marks as m (post, kid, st, cheer) values (p, k, coalesce(state, 0), say) on conflict (post, kid) do update set st = coalesce(state, m.st), cheer = coalesce(say, m.cheer);
end $$;

create or replace function public.class_feed(k uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a boolean := public.is_guardian(k); g uuid; ok boolean; begin
  if not (a or public.is_device(k)) then raise exception 'no_access'; end if;
  select cls, active into g, ok from public.members where kid = k; if g is null then return null; end if;
  if not ok then return jsonb_build_object('name', (select name from public.classes where id = g), 'active', false); end if;
  return jsonb_build_object('id', g, 'active', true, 'name', (select name from public.classes where id = g),
    'boss', a and (not public.class_led(g) or exists (select 1 from public.classes where id = g and owner = auth.uid())),
    'members', (select jsonb_agg(jsonb_build_object('id', m.kid, 'name', x.profile->>'name', 'active', m.active, 'who', case when a then m.who end, 'me', m.kid = k) order by m.made) from public.members m join public.kids x on x.id = m.kid where m.cls = g and (m.active or a)),
    'posts', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'kind', p.kind, 'data', p.data, 'at', p.at, 'by', x.profile->>'name', 'label', p.label, 'mine', p.person = auth.uid(),
        'st', coalesce((select st from public.marks where post = p.id and kid = k), 0), 'taken', (select count(*) from public.marks where post = p.id and st > 0),
        'done', coalesce((select jsonb_agg(y.profile->>'name' order by y.profile->>'name') from public.marks q join public.kids y on y.id = q.kid where q.post = p.id and q.st = 2), '[]'),
        'say', coalesce((select jsonb_agg(jsonb_build_object('n', y.profile->>'name', 'c', q.cheer, 'me', q.kid = k)) from public.marks q join public.kids y on y.id = q.kid where q.post = p.id and q.cheer is not null), '[]')) order by p.id desc)
      from (select * from public.posts where cls = g and (a or kind <> 'adult') and (kind = 'tt' or at > now() - interval '30 days') order by id desc limit 150) p join public.kids x on x.id = p.kid), '[]'));
end $$;

revoke execute on function public.class_of(uuid, boolean), public.class_led(uuid), public.class_new(uuid, text), public.class_code(uuid, boolean), public.class_join(uuid, text), public.class_ok(uuid, uuid), public.class_out(uuid, uuid),
  public.class_post(uuid, text, jsonb), public.class_unpost(uuid, bigint), public.class_mark(uuid, bigint, int, int), public.class_feed(uuid) from public, anon, authenticated;
grant execute on function public.class_new(uuid, text), public.class_code(uuid, boolean), public.class_join(uuid, text), public.class_ok(uuid, uuid), public.class_out(uuid, uuid),
  public.class_post(uuid, text, jsonb), public.class_unpost(uuid, bigint), public.class_mark(uuid, bigint, int, int), public.class_feed(uuid) to authenticated;
commit;
notify pgrst, 'reload schema';
