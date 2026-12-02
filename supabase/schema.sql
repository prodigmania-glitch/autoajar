-- =====================================================================
-- AutoAjar · skema Supabase
-- Jalankan SEKALI di Supabase → SQL Editor → New query → tempel semua → Run.
-- Aman dijalankan ulang (untuk pembaruan): tabel & data yang ada tidak dihapus.
--
-- Isi:
--   profiles      akun guru (nama, status persetujuan, peran, API key Gemini)
--   user_data     data AutoAjar terbaru tiap guru (JSON gzip + base64)
--   user_history  riwayat versi (cadangan otomatis, maks. 10 per guru)
--   app_settings  pengaturan publik (mode pendaftaran, no. WA admin)
--   app_secrets   (tidak dipakai lagi; database CP kini terbuka di assets/cpdb.js)
--   buyers        daftar pembeli lisensi lama (aktivasi otomatis saat mendaftar)
-- Akun PERTAMA yang mendaftar otomatis menjadi admin aktif.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- tabel ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null default '',
  name        text not null default '',
  wa          text not null default '',
  role        text not null default 'user'    check (role in ('user','admin')),
  status      text not null default 'pending' check (status in ('pending','active','disabled')),
  ai_key      text,
  note        text not null default '',
  created_at  timestamptz not null default now(),
  last_seen   timestamptz
);

create table if not exists public.user_data (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  t           bigint   not null default 0,
  sid         text     not null default '',
  z           smallint not null default 0,
  d           text     not null,
  size        integer  not null default 0,
  ringkas     text     not null default '',
  updated_at  timestamptz not null default now()
);

create table if not exists public.user_history (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  t           bigint   not null default 0,
  z           smallint not null default 0,
  d           text     not null,
  size        integer  not null default 0,
  ringkas     text     not null default '',
  alasan      text     not null default '',
  created_at  timestamptz not null default now()
);
create index if not exists user_history_user_idx on public.user_history (user_id, created_at desc);

create table if not exists public.app_settings (k text primary key, v text not null default '');
create table if not exists public.app_secrets  (k text primary key, v text not null default '');
insert into public.app_settings (k, v) values ('register_mode', 'approval'), ('wa_admin', '') on conflict (k) do nothing;
insert into public.app_secrets  (k, v) values ('cp_key', '') on conflict (k) do nothing;

-- pembeli versi lama (lisensi Apps Script). 1 lisensi = 1 akun (claimed_by).
create table if not exists public.buyers (
  id          bigint generated always as identity primary key,
  email       text not null default '',
  wa          text not null default '',
  kode        text not null default '',
  nama        text not null default '',
  claimed_by  uuid references public.profiles(id) on delete set null,
  claimed_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists buyers_email_idx on public.buyers (email);
alter table public.profiles add column if not exists claim_fail smallint not null default 0;

-- ---------- fungsi bantu ----------
create or replace function public.aa_is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and status = 'active');
$$;

create or replace function public.aa_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and status = 'active' and role = 'admin');
$$;

-- ---------- pencocokan pembeli lama ----------
-- WA: 0812… / 812… / +62812… → 62812…
create or replace function public.aa_wa_norm(p text) returns text
language sql immutable as $$
  select case when d like '0%' then '62' || substr(d, 2) when d like '8%' then '62' || d else d end
    from (select regexp_replace(coalesce(p, ''), '\D', '', 'g') as d) x;
$$;
-- Kode: "ajar-ab12-cd34" / "AB12CD34" → AJARAB12CD34
create or replace function public.aa_kode_norm(p text) returns text
language sql immutable as $$
  select case when n = '' then '' when n like 'AJAR%' then n else 'AJAR' || n end
    from (select regexp_replace(upper(coalesce(p, '')), '[^A-Z0-9]', '', 'g') as n) x;
$$;

/* Cari lisensi yang belum dipakai: kode lisensi cocok, ATAU email + WA sama dengan saat checkout. */
create or replace function public.aa_buyer_match(p_email text, p_wa text, p_kode text) returns bigint
language plpgsql stable security definer set search_path = public as $$
declare
  k text := aa_kode_norm(p_kode);
  w text := aa_wa_norm(p_wa);
  e text := lower(trim(coalesce(p_email, '')));
  r bigint;
begin
  if length(k) > 4 then
    select b.id into r from buyers b where b.claimed_by is null and aa_kode_norm(b.kode) = k order by b.id limit 1;
    if r is not null then return r; end if;
  end if;
  if e <> '' and length(w) >= 9 then
    select b.id into r from buyers b where b.claimed_by is null and b.email = e and b.wa <> '' and aa_wa_norm(b.wa) = w order by b.id limit 1;
  end if;
  return r;
end $$;

/* Tandai lisensi dipakai akun ini & aktifkan akunnya. */
create or replace function public.aa_buyer_claim(p_user uuid, p_buyer bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare b buyers%rowtype;
begin
  update buyers set claimed_by = p_user, claimed_at = now() where id = p_buyer and claimed_by is null returning * into b;
  if not found then return false; end if;
  update profiles
     set status = case when status = 'pending' then 'active' else status end,
         note = case when note = '' then left('Pembeli lama' || case when b.kode <> '' then ' · ' || b.kode else '' end, 250) else note end
   where id = p_user;
  return true;
end $$;
revoke all on function public.aa_buyer_match(text, text, text) from public, anon, authenticated;
revoke all on function public.aa_buyer_claim(uuid, bigint) from public, anon, authenticated;

-- ---------- profil otomatis saat guru mendaftar ----------
create or replace function public.aa_on_signup() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  first_user boolean;
  mode text;
  b bigint;
begin
  perform pg_advisory_xact_lock(424242);
  select not exists (select 1 from profiles) into first_user;
  select v into mode from app_settings where k = 'register_mode';
  insert into profiles (id, email, name, wa, role, status)
  values (
    new.id,
    lower(coalesce(new.email, '')),
    left(trim(coalesce(new.raw_user_meta_data->>'name', '')), 120),
    left(regexp_replace(coalesce(new.raw_user_meta_data->>'wa', ''), '[^0-9+]', '', 'g'), 30),
    case when first_user then 'admin' else 'user' end,
    case when first_user or mode = 'open' then 'active' else 'pending' end
  )
  on conflict (id) do nothing;
  -- pembeli lama: kode lisensi / email + WA cocok → langsung aktif
  if not first_user then
    begin
      b := aa_buyer_match(new.email, new.raw_user_meta_data->>'wa', new.raw_user_meta_data->>'kode');
      if b is not null then perform aa_buyer_claim(new.id, b); end if;
    exception when others then null;   -- jangan sampai menggagalkan pendaftaran
    end;
  end if;
  return new;
end $$;

drop trigger if exists aa_on_signup on auth.users;
create trigger aa_on_signup after insert on auth.users
  for each row execute function public.aa_on_signup();

-- akun yang sudah ada sebelum skema ini dijalankan → buatkan profilnya
insert into public.profiles (id, email, name, role, status)
  select u.id, lower(coalesce(u.email, '')), left(coalesce(u.raw_user_meta_data->>'name', ''), 120), 'user', 'pending'
    from auth.users u
   where not exists (select 1 from public.profiles p where p.id = u.id);
-- belum ada admin sama sekali → akun paling awal menjadi admin aktif
update public.profiles set role = 'admin', status = 'active'
 where not exists (select 1 from public.profiles where role = 'admin')
   and id = (select id from public.profiles order by created_at, id limit 1);

-- ---------- keamanan baris (RLS) & hak kolom ----------
alter table public.profiles     enable row level security;
alter table public.user_data    enable row level security;
alter table public.user_history enable row level security;
alter table public.app_settings enable row level security;
alter table public.app_secrets  enable row level security;
alter table public.buyers       enable row level security;   -- tanpa policy: hanya lewat fungsi
revoke all on public.buyers from anon, authenticated;

revoke all on public.profiles, public.user_data, public.user_history, public.app_settings, public.app_secrets from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, wa, ai_key, last_seen) on public.profiles to authenticated;   -- guru TIDAK bisa mengubah status/peran sendiri
grant select on public.user_data, public.user_history, public.app_secrets to authenticated;
grant select on public.app_settings to anon, authenticated;

drop policy if exists "profil sendiri: baca"  on public.profiles;
drop policy if exists "profil sendiri: ubah"  on public.profiles;
create policy "profil sendiri: baca" on public.profiles for select to authenticated using (id = auth.uid());
create policy "profil sendiri: ubah" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "data sendiri (akun aktif)" on public.user_data;
create policy "data sendiri (akun aktif)" on public.user_data for select to authenticated using (user_id = auth.uid() and public.aa_is_active());

drop policy if exists "riwayat sendiri (akun aktif)" on public.user_history;
create policy "riwayat sendiri (akun aktif)" on public.user_history for select to authenticated using (user_id = auth.uid() and public.aa_is_active());

drop policy if exists "pengaturan publik" on public.app_settings;
create policy "pengaturan publik" on public.app_settings for select to anon, authenticated using (true);

drop policy if exists "rahasia untuk akun aktif" on public.app_secrets;
create policy "rahasia untuk akun aktif" on public.app_secrets for select to authenticated using (public.aa_is_active());

-- ---------- simpan data (dengan deteksi bentrok & cadangan otomatis) ----------
create or replace function public.aa_snapshot(p_user uuid, p_alasan text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into user_history (user_id, t, z, d, size, ringkas, alasan)
    select user_id, t, z, d, size, ringkas, p_alasan from user_data where user_id = p_user;
  delete from user_history where user_id = p_user and id not in (
    select id from user_history where user_id = p_user order by created_at desc, id desc limit 10);
end $$;
revoke all on function public.aa_snapshot(uuid, text) from public, anon, authenticated;

create or replace function public.aa_save(p_t bigint, p_base bigint, p_force boolean, p_z integer, p_d text,
                                          p_size integer, p_sid text, p_ringkas text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cur user_data%rowtype;
  last_snap timestamptz;
  new_t bigint := greatest(coalesce(p_t, 1), 1);
begin
  if uid is null or not aa_is_active() then
    return jsonb_build_object('ok', false, 'login', true, 'error', 'Akun belum aktif atau sesi berakhir.');
  end if;
  if p_d is null or p_d = '' then return jsonb_build_object('ok', false, 'error', 'Data kosong.'); end if;
  if length(p_d) > 25 * 1024 * 1024 then return jsonb_build_object('ok', false, 'error', 'Data melebihi batas 25 MB.'); end if;
  if p_z not in (0, 1) then return jsonb_build_object('ok', false, 'error', 'Format kompresi tidak dikenal.'); end if;

  select * into cur from user_data where user_id = uid for update;
  if found then
    if not coalesce(p_force, false) and cur.t > coalesce(p_base, 0) and cur.sid is distinct from p_sid then
      return jsonb_build_object('ok', false, 'conflict', true, 'error', 'Data di server lebih baru (disimpan dari perangkat/tab lain).',
                                't', cur.t, 'at', extract(epoch from cur.updated_at)::bigint, 'ringkas', cur.ringkas);
    end if;
    select max(created_at) into last_snap from user_history where user_id = uid;
    if coalesce(p_force, false) or last_snap is null or last_snap < now() - interval '30 minutes' then
      perform aa_snapshot(uid, case when coalesce(p_force, false) then 'sebelum ditimpa' else 'otomatis' end);
    end if;
    new_t := greatest(new_t, cur.t + 1);
    update user_data set t = new_t, sid = left(coalesce(p_sid, ''), 40), z = p_z, d = p_d, size = greatest(coalesce(p_size, 0), 0),
                         ringkas = left(coalesce(p_ringkas, ''), 250), updated_at = now()
     where user_id = uid;
  else
    insert into user_data (user_id, t, sid, z, d, size, ringkas)
    values (uid, new_t, left(coalesce(p_sid, ''), 40), p_z, p_d, greatest(coalesce(p_size, 0), 0), left(coalesce(p_ringkas, ''), 250));
  end if;
  return jsonb_build_object('ok', true, 't', new_t, 'at', extract(epoch from now())::bigint);
end $$;

create or replace function public.aa_restore(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  h user_history%rowtype;
  cur_t bigint;
  new_t bigint;
begin
  if uid is null or not aa_is_active() then return jsonb_build_object('ok', false, 'login', true, 'error', 'Akun belum aktif.'); end if;
  select * into h from user_history where id = p_id and user_id = uid;
  if not found then return jsonb_build_object('ok', false, 'error', 'Versi tidak ditemukan.'); end if;
  select t into cur_t from user_data where user_id = uid for update;
  new_t := greatest((extract(epoch from clock_timestamp()) * 1000)::bigint, coalesce(cur_t, 0) + 1);
  if cur_t is not null then
    perform aa_snapshot(uid, 'sebelum dipulihkan');
    update user_data set t = new_t, sid = 'restore', z = h.z, d = h.d, size = h.size, ringkas = h.ringkas, updated_at = now() where user_id = uid;
  else
    insert into user_data (user_id, t, sid, z, d, size, ringkas) values (uid, new_t, 'restore', h.z, h.d, h.size, h.ringkas);
  end if;
  return jsonb_build_object('ok', true, 't', new_t);
end $$;

-- ---------- aktivasi oleh guru yang menunggu (kode lisensi / email + WA) ----------
create or replace function public.aa_claim(p_kode text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  p profiles%rowtype;
  b bigint;
  has_kode boolean := length(aa_kode_norm(p_kode)) > 4;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'Sesi berakhir. Silakan masuk lagi.'); end if;
  select * into p from profiles where id = uid for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'Profil tidak ditemukan.'); end if;
  if p.status = 'active' then return jsonb_build_object('ok', true, 'active', true); end if;
  if p.status <> 'pending' then return jsonb_build_object('ok', false, 'error', 'Akun ini dinonaktifkan admin.'); end if;
  if p.claim_fail >= 30 then
    return jsonb_build_object('ok', false, 'error', case when has_kode then 'Terlalu banyak percobaan. Hubungi admin untuk aktivasi.' end);
  end if;
  b := aa_buyer_match(p.email, p.wa, p_kode);
  if b is not null and aa_buyer_claim(uid, b) then return jsonb_build_object('ok', true, 'active', true); end if;
  update profiles set claim_fail = claim_fail + 1 where id = uid;
  return jsonb_build_object('ok', false, 'error', case when has_kode then 'Kode lisensi tidak ditemukan atau sudah dipakai akun lain.' end);
end $$;

-- ---------- fungsi admin ----------
create or replace function public.aa_admin_users()
returns table (id uuid, email text, name text, wa text, role text, status text, note text, has_key boolean,
               created_at timestamptz, last_seen timestamptz, dsize integer, dbytes bigint, dat timestamptz, dring text, hbytes bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not aa_is_admin() then raise exception 'Khusus admin' using errcode = '42501'; end if;
  return query
    select p.id, p.email, p.name, p.wa, p.role, p.status, p.note, (p.ai_key is not null and p.ai_key <> ''),
           p.created_at, p.last_seen, d.size, coalesce(length(d.d), 0)::bigint, d.updated_at, d.ringkas,
           coalesce((select sum(length(x.d)) from user_history x where x.user_id = p.id), 0)::bigint
      from profiles p left join user_data d on d.user_id = p.id
     order by case p.status when 'pending' then 0 else 1 end, p.created_at desc;
end $$;

create or replace function public.aa_admin_set(p_id uuid, p_field text, p_value text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not aa_is_admin() then raise exception 'Khusus admin' using errcode = '42501'; end if;
  if p_field in ('status', 'role') and p_id = auth.uid() then raise exception 'Tidak bisa mengubah status/peran akun sendiri.'; end if;
  if p_field = 'status' and p_value in ('pending', 'active', 'disabled') then
    update profiles set status = p_value where id = p_id;
    if p_value = 'disabled' then
      begin delete from auth.sessions where user_id = p_id; exception when others then null; end;
    end if;
  elsif p_field = 'role' and p_value in ('user', 'admin') then
    update profiles set role = p_value where id = p_id;
  elsif p_field = 'note' then
    update profiles set note = left(coalesce(p_value, ''), 250) where id = p_id;
  else
    raise exception 'Isian tidak dikenal.';
  end if;
end $$;

create or replace function public.aa_admin_reset_password(p_id uuid) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  pw text;
  chars text := 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if not aa_is_admin() then raise exception 'Khusus admin' using errcode = '42501'; end if;
  select string_agg(substr(chars, 1 + (get_byte(b, i) % length(chars)), 1), '')
    into pw from (select gen_random_bytes(10) b) r, generate_series(0, 9) i;
  update auth.users set encrypted_password = crypt(pw, gen_salt('bf', 10)), updated_at = now() where id = p_id;
  begin delete from auth.sessions where user_id = p_id; exception when others then null; end;  -- keluarkan dari semua perangkat
  return pw;
end $$;

create or replace function public.aa_admin_delete(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not aa_is_admin() then raise exception 'Khusus admin' using errcode = '42501'; end if;
  if p_id = auth.uid() then raise exception 'Tidak bisa menghapus akun sendiri.'; end if;
  delete from auth.users where id = p_id;   -- profil, data, dan riwayat ikut terhapus (cascade)
end $$;

create or replace function public.aa_admin_settings(p_register_mode text, p_wa text, p_cp_key text, p_clear_cp boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not aa_is_admin() then raise exception 'Khusus admin' using errcode = '42501'; end if;
  if p_register_mode in ('approval', 'open') then
    update app_settings set v = p_register_mode where k = 'register_mode';
  end if;
  update app_settings set v = left(regexp_replace(coalesce(p_wa, ''), '[^0-9+]', '', 'g'), 20) where k = 'wa_admin';
  if coalesce(p_clear_cp, false) then
    update app_secrets set v = '' where k = 'cp_key';
  elsif coalesce(p_cp_key, '') <> '' then
    update app_secrets set v = trim(p_cp_key) where k = 'cp_key';
  end if;
end $$;

create or replace function public.aa_admin_buyers()
returns table (id bigint, email text, wa text, kode text, nama text, claimed_by uuid, claimed_email text, claimed_name text, claimed_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not aa_is_admin() then raise exception 'Khusus admin' using errcode = '42501'; end if;
  return query
    select b.id, b.email, b.wa, b.kode, b.nama, b.claimed_by, p.email, p.name, b.claimed_at
      from buyers b left join profiles p on p.id = b.claimed_by
     order by b.id desc;
end $$;

/* Impor daftar pembeli: [{email, wa, kode, nama}, …]. Baris yang sudah ada dilewati.
   Setelah impor, pendaftar yang menunggu & cocok (email + WA) langsung diaktifkan. */
create or replace function public.aa_admin_buyers_import(p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  r jsonb; e text; w text; k text; n text;
  added int := 0; skipped int := 0; act int := 0;
  pu record; b bigint;
begin
  if not aa_is_admin() then raise exception 'Khusus admin' using errcode = '42501'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Format data tidak dikenal.'; end if;
  if jsonb_array_length(p_rows) > 20000 then raise exception 'Maksimal 20.000 baris sekali impor.'; end if;
  for r in select value from jsonb_array_elements(p_rows) loop
    e := left(lower(trim(coalesce(r->>'email', ''))), 190);
    w := left(aa_wa_norm(r->>'wa'), 30);
    k := left(upper(trim(coalesce(r->>'kode', ''))), 40);
    n := left(trim(coalesce(r->>'nama', '')), 120);
    if (e = '' or w = '') and k = '' then skipped := skipped + 1; continue; end if;
    if (k <> '' and exists (select 1 from buyers x where aa_kode_norm(x.kode) = aa_kode_norm(k)))
       or (k = '' and exists (select 1 from buyers x where x.email = e and x.wa = w)) then
      skipped := skipped + 1; continue;
    end if;
    insert into buyers (email, wa, kode, nama) values (e, w, k, n);
    added := added + 1;
  end loop;
  for pu in select p.id, p.email, p.wa from profiles p where p.status = 'pending' loop
    b := aa_buyer_match(pu.email, pu.wa, null);
    if b is not null and aa_buyer_claim(pu.id, b) then act := act + 1; end if;
  end loop;
  return jsonb_build_object('added', added, 'skipped', skipped, 'activated', act);
end $$;

create or replace function public.aa_admin_buyer_set(p_id bigint, p_action text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not aa_is_admin() then raise exception 'Khusus admin' using errcode = '42501'; end if;
  if p_action = 'unclaim' then update buyers set claimed_by = null, claimed_at = null where id = p_id;
  elsif p_action = 'delete' then delete from buyers where id = p_id;
  else raise exception 'Aksi tidak dikenal.'; end if;
end $$;

-- hanya pengguna login yang boleh memanggil fungsi (anon tidak)
revoke all on function public.aa_save(bigint, bigint, boolean, integer, text, integer, text, text) from public, anon;
revoke all on function public.aa_restore(bigint) from public, anon;
revoke all on function public.aa_admin_users() from public, anon;
revoke all on function public.aa_admin_set(uuid, text, text) from public, anon;
revoke all on function public.aa_admin_reset_password(uuid) from public, anon;
revoke all on function public.aa_admin_delete(uuid) from public, anon;
revoke all on function public.aa_admin_settings(text, text, text, boolean) from public, anon;
revoke all on function public.aa_claim(text) from public, anon;
revoke all on function public.aa_admin_buyers() from public, anon;
revoke all on function public.aa_admin_buyers_import(jsonb) from public, anon;
revoke all on function public.aa_admin_buyer_set(bigint, text) from public, anon;
grant execute on function public.aa_save(bigint, bigint, boolean, integer, text, integer, text, text) to authenticated;
grant execute on function public.aa_restore(bigint) to authenticated;
grant execute on function public.aa_admin_users() to authenticated;
grant execute on function public.aa_admin_set(uuid, text, text) to authenticated;
grant execute on function public.aa_admin_reset_password(uuid) to authenticated;
grant execute on function public.aa_admin_delete(uuid) to authenticated;
grant execute on function public.aa_admin_settings(text, text, text, boolean) to authenticated;
grant execute on function public.aa_claim(text) to authenticated;
grant execute on function public.aa_admin_buyers() to authenticated;
grant execute on function public.aa_admin_buyers_import(jsonb) to authenticated;
grant execute on function public.aa_admin_buyer_set(bigint, text) to authenticated;
grant execute on function public.aa_is_active() to authenticated;
grant execute on function public.aa_is_admin() to authenticated;

-- selesai ✓
