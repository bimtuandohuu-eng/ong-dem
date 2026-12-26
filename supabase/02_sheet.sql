-- Ong Đêm, bước 2: cho Google Sheet của người quản trị chép dữ liệu mỗi đêm.
-- Dán toàn bộ vào Supabase > SQL Editor > Run. Kết quả hiện ra một khóa: chép vào Google Sheet, không gửi cho ai.
-- Khóa này chỉ đọc được, không sửa hay xóa được gì. Chạy lại tệp này thì khóa cũ hết hiệu lực và có khóa mới.
begin;
create table if not exists public.sheet_key (id int primary key default 1 check (id = 1), hash bytea not null, made timestamptz not null default now());
alter table public.sheet_key enable row level security;
revoke all on public.sheet_key from public, anon, authenticated;

-- Chỉ gọi được từ SQL Editor. Bảng chỉ giữ dấu vết của khóa nên không xem lại được, mất thì tạo khóa mới.
create or replace function public.sheet_key_new() returns text language plpgsql volatile security definer set search_path = '' as $$
declare s text := 'ongdem_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''); begin
  insert into public.sheet_key(id, hash) values (1, sha256(convert_to(s, 'UTF8'))) on conflict (id) do update set hash = excluded.hash, made = now(); return s;
end $$;

create or replace function public.sheet_export(key text, after_ver bigint) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.sheet_key where hash = sha256(convert_to(coalesce(key, ''), 'UTF8'))) then raise exception 'bad_key'; end if;
  return jsonb_build_object(
    'kids', case when after_ver > 0 then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'profile', x.profile, 'made', x.created_at, 'seen', x.seen_at,
      'adults', (select string_agg(g.label || case when g.active then '' else ' (chờ duyệt)' end, ', ' order by g.created_at) from public.guardians g where g.kid = x.id)) order by x.created_at) from public.kids x), '[]') end,
    'items', coalesce((select jsonb_agg(jsonb_build_object('kid', i.kid, 'id', i.id, 'kind', i.kind, 'u', i.u, 'ver', i.ver, 'data', i.data) order by i.ver) from (select * from public.items where ver > after_ver order by ver limit 3000) i), '[]'));
end $$;

revoke execute on function public.sheet_key_new(), public.sheet_export(text, bigint) from public, anon, authenticated;
grant execute on function public.sheet_export(text, bigint) to anon, authenticated;
commit;
notify pgrst, 'reload schema';
select public.sheet_key_new() as khoa_cho_google_sheet;
