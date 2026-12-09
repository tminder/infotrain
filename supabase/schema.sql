-- Infotrain – Datenbankschema für Supabase (D-007)
-- Im Supabase-Dashboard unter "SQL Editor" einfügen und ausführen. Mehrfach ausführbar.
-- Noch ohne Firmendaten: Die App läuft vorerst als Demo nur auf dem Gerät. Tabellen für Firmen,
-- Personen und Meldungen kommen, sobald F-001 (Anmeldung) und F-002 (Datenschutz) geklärt sind.

-- Supabase wach halten (D-007): Gratis-Projekte werden nach 7 Tagen ohne Aktivität pausiert.
create table if not exists public.keepalive (id int primary key default 1 check (id = 1), at timestamptz not null default now());
alter table public.keepalive enable row level security; -- kein direkter Zugriff, nur über ping()

create or replace function public.ping()
returns timestamptz language sql volatile security definer set search_path = public as $$
  insert into keepalive (id, at) values (1, now()) on conflict (id) do update set at = excluded.at returning at;
$$;
revoke all on function public.ping() from public;
grant execute on function public.ping() to anon, authenticated;

-- Stand dieses Skripts (D-007). Bei JEDER Änderung an diesem Skript erhöhen, hier und in der Funktion.
-- Der Workflow „Supabase wach halten“ vergleicht täglich und nach jedem Push von schema.sql mit der Datenbank
-- und schlägt fehl (GitHub schickt eine Mail), solange das Skript nicht im SQL-Editor ausgeführt wurde.
-- SCHEMA_VERSION 1
create or replace function public.schema_version()
returns integer language sql immutable as $$ select 1 $$;
revoke all on function public.schema_version() from public;
grant execute on function public.schema_version() to anon, authenticated;

notify pgrst, 'reload schema';
