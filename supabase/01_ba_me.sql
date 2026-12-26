-- Ong Đêm, bước 1: đồng bộ, nối ba mẹ với bé, theo dõi bài tập.
-- Dán toàn bộ vào Supabase > SQL Editor > Run. Chạy lại nhiều lần không mất dữ liệu.
-- Nguyên tắc: không ai đọc hay ghi thẳng vào bảng. Mọi việc đi qua các hàm bên dưới, hàm nào cũng tự kiểm tra quyền.
begin;

create table if not exists public.kids (
  id uuid primary key default gen_random_uuid(),
  device uuid not null references auth.users(id) on delete cascade, -- máy của bé
  profile jsonb not null, u bigint not null default 0,
  created_at timestamptz not null default now(), seen_at timestamptz not null default now());
create index if not exists kids_device on public.kids(device);

create table if not exists public.guardians (
  kid uuid not null references public.kids(id) on delete cascade,
  person uuid not null references auth.users(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 20),
  active boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (kid, person));
create index if not exists guardians_person on public.guardians(person);

create sequence if not exists public.item_ver;
create table if not exists public.items (
  kid uuid not null references public.kids(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 60),
  kind text not null check (kind in ('task', 'test', 'focus')),
  data jsonb not null check (pg_column_size(data) < 4000),
  u bigint not null, ver bigint not null default nextval('public.item_ver'),
  primary key (kid, id));
create index if not exists items_ver on public.items(kid, ver);

create table if not exists public.notes (
  id bigint generated always as identity primary key,
  kid uuid not null references public.kids(id) on delete cascade,
  person uuid, label text not null,
  kind text not null check (kind in ('nhac', 'khen', 'xem')),
  task text, msg text not null default '' check (char_length(msg) <= 120),
  at timestamptz not null default now(), seen_at timestamptz);
create index if not exists notes_kid on public.notes(kid, id);

create table if not exists public.codes (
  code text primary key, kid uuid not null references public.kids(id) on delete cascade,
  expires_at timestamptz not null);
create table if not exists public.tries (person uuid not null references auth.users(id) on delete cascade, at timestamptz not null default now());
create index if not exists tries_person on public.tries(person, at);

alter table public.kids enable row level security;
alter table public.guardians enable row level security;
alter table public.items enable row level security;
alter table public.notes enable row level security;
alter table public.codes enable row level security;
alter table public.tries enable row level security;
revoke all on public.kids, public.guardians, public.items, public.notes, public.codes, public.tries from public, anon, authenticated;
revoke all on sequence public.item_ver from public, anon, authenticated;

-- Quyền: máy của bé, hoặc người lớn đã được duyệt
create or replace function public.is_device(k uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.kids where id = k and device = auth.uid()) $$;
create or replace function public.is_guardian(k uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.guardians where kid = k and person = auth.uid() and active) $$;

-- Máy của bé: bật kết nối
create or replace function public.kid_create(profile jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare r uuid; begin
  if auth.uid() is null then raise exception 'no_access'; end if;
  if pg_column_size(profile) > 20000 or jsonb_typeof(profile) <> 'object' then raise exception 'bad_data'; end if;
  if (select count(*) from public.kids where device = auth.uid()) >= 8 then raise exception 'too_many'; end if;
  insert into public.kids(device, profile) values (auth.uid(), profile) returning id into r; return r;
end $$;

create or replace function public.kid_delete(k uuid) returns void language plpgsql security definer set search_path = '' as $$
begin delete from public.kids where id = k and device = auth.uid(); end $$;

-- Máy của bé: gửi thay đổi rồi nhận lại những gì mới. Bản ghi có u lớn hơn thì thắng.
create or replace function public.kid_sync(k uuid, prof jsonb, changes jsonb, after_ver bigint, seen bigint[]) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_device(k) then raise exception 'no_access'; end if;
  perform 1 from public.kids where id = k for update; -- xếp hàng từng bé để không sót số thứ tự ver
  if jsonb_typeof(changes) <> 'array' or jsonb_array_length(changes) > 300 or pg_column_size(prof) > 20000 then raise exception 'bad_data'; end if;
  update public.kids set seen_at = now(), profile = coalesce(prof, profile) where id = k;
  insert into public.items as i (kid, id, kind, data, u)
    select k, c->>'id', c->>'kind', c->'data', (c->>'u')::bigint from jsonb_array_elements(changes) c
    on conflict (kid, id) do update set data = excluded.data, u = excluded.u, ver = nextval('public.item_ver')
    where excluded.u > i.u and excluded.kind = i.kind;
  if (select count(*) from public.items where kid = k) > 20000 then raise exception 'too_many'; end if;
  update public.notes set seen_at = now() where kid = k and id = any(seen) and seen_at is null;
  return public.bundle(k, after_ver);
end $$;

create or replace function public.bundle(k uuid, after_ver bigint) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', x.id, 'profile', x.profile, 'seen_at', x.seen_at,
    'ver', greatest(after_ver, coalesce((select max(ver) from public.items where kid = k), 0)),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'data', data, 'u', u) order by ver) from public.items where kid = k and ver > after_ver), '[]'),
    'guardians', coalesce((select jsonb_agg(jsonb_build_object('id', person, 'label', label, 'active', active, 'me', person = auth.uid(), 'at', created_at) order by created_at) from public.guardians where kid = k), '[]'),
    'notes', coalesce((select jsonb_agg(to_jsonb(n) - 'person' - 'kid' order by n.id) from (select * from public.notes where kid = k and at > now() - interval '14 days' order by id desc limit 200) n), '[]'))
  from public.kids x where x.id = k $$;

-- Mã kết nối: 6 ký tự, dùng một lần, hết hạn sau 10 phút
create or replace function public.code_new(k uuid) returns text language plpgsql volatile security definer set search_path = '' as $$
declare c text := ''; a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea := decode(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'hex'); i int := 0; n int; begin
  if not (public.is_device(k) or public.is_guardian(k)) then raise exception 'no_access'; end if;
  while char_length(c) < 6 and i < 32 loop
    n := get_byte(b, i); if i % 16 not in (6, 8) and n < 248 then c := c || substr(a, n % 31 + 1, 1); end if; i := i + 1;
  end loop;
  delete from public.codes where kid = k or expires_at < now();
  insert into public.codes values (c, k, now() + interval '10 minutes'); return c;
end $$;

-- Ba mẹ nhập mã. Người đầu tiên vào ngay, người sau chờ duyệt.
create or replace function public.code_use(c text, who text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare k uuid; ok boolean; begin
  if auth.uid() is null then raise exception 'no_access'; end if;
  delete from public.tries where at < now() - interval '1 day';
  if (select count(*) from public.tries where person = auth.uid() and at > now() - interval '1 hour') >= 10 then return jsonb_build_object('error', 'slow_down'); end if;
  delete from public.codes where code = upper(c) and expires_at > now() returning kid into k;
  if k is null then insert into public.tries(person) values (auth.uid()); return jsonb_build_object('error', 'bad_code'); end if;
  if public.is_device(k) then return jsonb_build_object('error', 'own_device'); end if;
  perform 1 from public.kids where id = k for update;
  if (select count(*) from public.guardians where kid = k) >= 6 then return jsonb_build_object('error', 'too_many'); end if;
  ok := not exists (select 1 from public.guardians where kid = k and active);
  insert into public.guardians as g (kid, person, label, active) values (k, auth.uid(), left(trim(who), 20), ok)
    on conflict (kid, person) do update set label = excluded.label returning g.active into ok;
  return jsonb_build_object('kid', k, 'active', ok);
end $$;

-- Duyệt người mới: người lớn đã nối, hoặc máy của bé nếu chờ quá 24 giờ (phòng khi ba mẹ mất máy cũ)
create or replace function public.guardian_ok(k uuid, p uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.is_guardian(k) then update public.guardians set active = true where kid = k and person = p;
  elsif public.is_device(k) then
    update public.guardians set active = true where kid = k and person = p and created_at < now() - interval '24 hours';
    if not found then raise exception 'wait'; end if;
  else raise exception 'no_access'; end if;
end $$;
-- Tự rời, hoặc người đã nối gỡ người đang chờ
create or replace function public.guardian_out(k uuid, p uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p = auth.uid() then delete from public.guardians where kid = k and person = p;
  elsif public.is_guardian(k) then delete from public.guardians where kid = k and person = p and not active;
  else raise exception 'no_access'; end if;
end $$;

-- Ba mẹ xem các bé đã nối. after_ver: {"<mã bé>": số ver đã có}
create or replace function public.my_kids(after_ver jsonb) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(case when g.active then public.bundle(g.kid, coalesce((after_ver->>(g.kid::text))::bigint, 0)) else jsonb_build_object('id', g.kid, 'pending', true) end order by g.created_at), '[]')
  from public.guardians g where g.person = auth.uid() $$;

-- Ba mẹ thêm bài cô giao: bé tự xếp giờ, nên không nhận giờ học hay trạng thái xong
create or replace function public.task_add(k uuid, s text, t text, due text, min int) returns void language plpgsql security definer set search_path = '' as $$
declare i text := gen_random_uuid()::text; ms bigint := (extract(epoch from now()) * 1000)::bigint; w text; begin
  if not public.is_guardian(k) then raise exception 'no_access'; end if;
  if char_length(trim(t)) not between 1 and 60 or char_length(s) not between 1 and 60 or due !~ '^\d{4}-\d\d-\d\d$' or min not between 5 and 60 then raise exception 'bad_data'; end if;
  if (select count(*) from public.items where kid = k and u > ms - 86400000 and data->>'by' <> '') >= 100 then raise exception 'too_many'; end if;
  perform 1 from public.kids where id = k for update;
  select label into w from public.guardians where kid = k and person = auth.uid();
  insert into public.items(kid, id, kind, data, u) values (k, i, 'task', jsonb_build_object('id', i, 's', s, 't', trim(t), 'due', due, 'min', min, 'plan', null, 'done', null, 'foc', false, 'link', '', 'made', '', 'by', w, 'u', ms, 'x', 0), ms);
end $$;

-- Nhắc, khen, xác nhận đã xem. Một bài chỉ được nhắc một lần trong 3 giờ, tính chung cả ba và mẹ.
create or replace function public.note_add(k uuid, what text, tk text, m text) returns text language plpgsql security definer set search_path = '' as $$
declare w text; begin
  if not public.is_guardian(k) then raise exception 'no_access'; end if;
  if not exists (select 1 from public.items where kid = k and id = tk and kind = 'task') then raise exception 'bad_data'; end if;
  perform 1 from public.kids where id = k for update;
  if exists (select 1 from public.notes where kid = k and task = tk and kind = what and at > now() - (case what when 'nhac' then interval '3 hours' else interval '14 days' end)) then return 'already'; end if;
  select label into w from public.guardians where kid = k and person = auth.uid();
  insert into public.notes(kid, person, label, kind, task, msg) values (k, auth.uid(), w, what, tk, coalesce(m, '')); return 'ok';
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.kid_create(jsonb), public.kid_delete(uuid), public.kid_sync(uuid, jsonb, jsonb, bigint, bigint[]), public.code_new(uuid), public.code_use(text, text),
  public.guardian_ok(uuid, uuid), public.guardian_out(uuid, uuid), public.my_kids(jsonb), public.task_add(uuid, text, text, text, int), public.note_add(uuid, text, text, text) to authenticated;
commit;
notify pgrst, 'reload schema';
