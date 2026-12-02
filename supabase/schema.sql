-- Odak · Supabase kurulumu
-- Supabase panelinde: SQL Editor → New query → bu dosyanın tamamını yapıştır → Run.
-- Birden fazla kez çalıştırmak güvenli.

-- 1) Veriler: her kullanıcının dokümanları (profil, gün, plan, vision kartı)
create table if not exists public.docs (
  user_id    uuid   not null references auth.users (id) on delete cascade,
  kind       text   not null check (kind in ('profile', 'session', 'day', 'plan', 'vision')),
  key        text   not null,
  data       jsonb,
  updated_at bigint not null,
  primary key (user_id, kind, key)
);
create index if not exists docs_user_updated on public.docs (user_id, updated_at);

-- Satır düzeyi güvenlik: herkes sadece kendi satırlarını görür ve değiştirir
alter table public.docs enable row level security;

drop policy if exists "docs_select_own" on public.docs;
drop policy if exists "docs_insert_own" on public.docs;
drop policy if exists "docs_update_own" on public.docs;
drop policy if exists "docs_delete_own" on public.docs;
create policy "docs_select_own" on public.docs for select to authenticated using ((select auth.uid()) = user_id);
create policy "docs_insert_own" on public.docs for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "docs_update_own" on public.docs for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "docs_delete_own" on public.docs for delete to authenticated using ((select auth.uid()) = user_id);

-- 2) Vision board görselleri: gizli depo, her kullanıcı sadece kendi klasörü (<kullanıcı-id>/...)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vision', 'vision', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "vision_select_own" on storage.objects;
drop policy if exists "vision_insert_own" on storage.objects;
drop policy if exists "vision_update_own" on storage.objects;
drop policy if exists "vision_delete_own" on storage.objects;
create policy "vision_select_own" on storage.objects for select to authenticated
  using (bucket_id = 'vision' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "vision_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'vision' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "vision_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'vision' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "vision_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'vision' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 3) "Hesabımı sil": kullanıcı kendi hesabını silebilir (veriler cascade ile silinir)
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from public.docs where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
