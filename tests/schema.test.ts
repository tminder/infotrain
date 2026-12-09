// Datenbank-Schema (supabase/schema.sql) mit einem echten Postgres im Speicher (PGlite) prüfen: mehrfach ausführbar, Version.
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'

let db: PGlite
const schema = readFileSync('supabase/schema.sql', 'utf8')

beforeAll(async () => {
  db = new PGlite()
  // Nachbildung der Supabase-Umgebung: Rollen, auth.uid()
  await db.exec(`create role authenticated nologin; create role anon nologin; create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated, anon;`)
  await db.exec(schema)
  await db.exec(schema) // muss mehrfach ausführbar sein
  await db.exec('grant usage on schema public to anon, authenticated; grant select, insert, update, delete on all tables in schema public to anon, authenticated;')
}, 30_000)

describe('schema.sql', () => {
  it('Version im Kommentar und in schema_version() stimmen überein', async () => {
    const comment = Number(schema.match(/^-- SCHEMA_VERSION (\d+)/m)?.[1])
    const fn = (await db.query<{ v: number }>('select public.schema_version() as v')).rows[0].v
    expect(fn).toBe(comment)
  })

  it('ping() geht für anonyme Nutzer, die Tabelle selbst nicht', async () => {
    await db.exec('set role anon')
    expect((await db.query('select public.ping()')).rows).toHaveLength(1)
    expect((await db.query('select * from public.keepalive')).rows).toHaveLength(0)
    await db.exec('reset role')
  })
})
