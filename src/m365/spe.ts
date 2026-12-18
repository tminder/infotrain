// Ablage in SharePoint Embedded (D-078): ein Container pro Einheit und einer für die Organisation.
// Jede Person liest und schreibt mit ihrem eigenen Konto (delegiert); was sie nicht lesen darf, liefert Microsoft nicht.
// Dateien: Organisation `org.json` (Struktur) und `container.json` (Einheit → Container, schreibt das Einrichtungsskript);
// pro Einheit `eigen.json`, `an-<Einheit>.json` und `an-<Einheit>-leitung.json` (siehe src/lib/partition.ts).
import type { MessageKey } from '../i18n'
import type { Org, Person, State } from '../lib/model'
import { assemble, publish, senders, type Bundle, type Files } from '../lib/partition'
import { containerType, ORG_CONTAINER } from './config'
import { batch, graph, graphAll, GraphError, type Token } from './graph'

export type Directory = { org: string; units: Record<string, string> }
type Item = { id: string; eTag: string; '@microsoft.graph.downloadUrl'?: string }
type Loaded<T> = { data: T; item: Item } | null

const path = (drive: string, name: string) => `/drives/${drive}/root:/${encodeURIComponent(name)}`
export const postName = (to: string) => `an-${to}.json`
export const leadsName = (to: string) => `an-${to}-leitung.json`

/** Container der Organisation finden (nur die, in denen die Person Mitglied ist) */
export async function findOrgContainer(token: Token): Promise<string | null> {
  const list = await graphAll<{ id: string; displayName: string }>(token, `/storage/fileStorage/containers?$filter=containerTypeId eq ${containerType()}&$select=id,displayName`)
  return list.find((c) => c.displayName === ORG_CONTAINER)?.id ?? null
}

/**
 * Inhalt laden: über die Download-Adresse ohne Token. SharePoint Embedded liefert sie nicht immer mit; dann über
 * `contentStream` (Beta), denn `/content` leitet per 302 um, und das blockiert der Browser bei Anfragen mit Token (CORS).
 */
async function download<T>(token: Token, drive: string, item: Item): Promise<T> {
  const url = item['@microsoft.graph.downloadUrl']
  if (!url) return graph<T>(token, `https://graph.microsoft.com/beta/drives/${drive}/items/${item.id}/contentStream`)
  const r = await fetch(url)
  if (!r.ok) throw new Error(`download ${r.status}`)
  return (await r.json()) as T
}

/** Mehrere JSON-Dateien lesen: Angaben gebündelt über Graph, Inhalt direkt über die Download-Adresse. Fehlt eine, ist sie null. */
export async function readMany<T>(token: Token, files: { key: string; drive: string; name: string }[]): Promise<Map<string, Loaded<T>>> {
  const meta = await batch(
    token,
    files.map((f, i) => ({ id: String(i), url: path(f.drive, f.name) })),
  )
  const out = new Map<string, Loaded<T>>()
  await Promise.all(
    files.map(async (f, i) => {
      const m = meta.get(String(i))
      if (m?.status !== 200) return out.set(f.key, null)
      const item = m.body as Item
      out.set(f.key, { data: await download<T>(token, f.drive, item), item })
    }),
  )
  return out
}

/** Datei schreiben. Mit `etag` nur, wenn sie seither niemand geändert hat (sonst GraphError 412). */
export async function writeJson(token: Token, drive: string, name: string, data: unknown, etag?: string): Promise<Item> {
  return graph<Item>(token, `${path(drive, name)}:/content`, {
    method: 'PUT',
    body: JSON.stringify(data),
    headers: { 'Content-Type': 'application/json', ...(etag ? { 'If-Match': etag } : {}) },
  })
}

/** Datei für Personen lesbar machen (Freigabe einzelner Dateien, ohne E-Mail) */
export async function share(token: Token, drive: string, itemId: string, people: string[]) {
  if (!people.length) return
  await graph(token, `/drives/${drive}/items/${itemId}/invite`, {
    method: 'POST',
    body: JSON.stringify({ recipients: people.map((objectId) => ({ objectId })), roles: ['read'], requireSignIn: true, sendInvitation: false }),
  })
}

/** Speicher einer Firma für eine Person: lädt den zusammengesetzten Stand und schreibt Änderungen ihrer Einheit */
export class SpeStore {
  private written = new Map<string, string>()
  private etags = new Map<string, string>()
  private shared = new Map<string, Set<string>>()
  dir: Directory | null = null
  orgDrive = ''
  /** Meldet, woran load() gerade arbeitet, als Schlüssel der Oberflächentexte (Anzeige beim Laden, Dauer in der Konsole) */
  onStep: (step: MessageKey | '') => void = () => {}
  private began = 0
  private mark(step: MessageKey | '') {
    const now = performance.now()
    if (this.began) console.info(`[Infotrain] ${Math.round(now - this.began)} ms`)
    this.began = now
    if (step) console.info(`[Infotrain] ${step}`)
    this.onStep(step)
  }

  private token: Token
  private me: string

  constructor(token: Token, me: string) {
    this.token = token
    this.me = me
  }

  /** Alles laden. null, wenn es den Container der Organisation (noch) nicht gibt. */
  async load(): Promise<State | null> {
    // Container der Organisation einmal suchen und im Browser merken: die Suche ist der langsamste Aufruf
    const cacheKey = `it:m365:orgDrive:${containerType()}:${this.me}`
    const readBase = (drive: string) =>
      readMany<unknown>(this.token, [
        { key: 'org', drive, name: 'org.json' },
        { key: 'dir', drive, name: 'container.json' },
      ])
    let orgDrive = this.orgDrive || localStorage.getItem(cacheKey) || ''
    this.mark('m365_stepOrg')
    let base = orgDrive ? await readBase(orgDrive) : null
    if (!base?.get('dir')) {
      this.mark('m365_stepFind')
      orgDrive = (await findOrgContainer(this.token)) ?? ''
      if (!orgDrive) {
        localStorage.removeItem(cacheKey)
        return null
      }
      this.mark('m365_stepOrg')
      base = await readBase(orgDrive)
    }
    localStorage.setItem(cacheKey, orgDrive)
    this.orgDrive = orgDrive
    const orgFile = base.get('org') as Loaded<Org>
    this.dir = (base.get('dir') as Loaded<Directory>)?.data ?? null
    if (orgFile) this.etags.set('org', orgFile.item.eTag)
    const org: Org = orgFile?.data ?? { name: '', levels: [{ id: 'l1', name: 'Stufe 1' }], units: [], people: [] }
    const person = org.people.find((p) => p.id === this.me)
    const myDrive = person && this.dir?.units[person.unitId]
    if (!person || !myDrive) return { org, rounds: [] }
    const from = senders(org, person.unitId).filter((u) => this.dir?.units[u])
    this.mark('m365_stepUnit')
    const files = await readMany<Bundle>(this.token, [
      { key: 'eigen', drive: myDrive, name: 'eigen.json' },
      ...from.map((u) => ({ key: `post:${u}`, drive: this.dir!.units[u], name: postName(person.unitId) })),
      ...(person.lead ? from.map((u) => ({ key: `leads:${u}`, drive: this.dir!.units[u], name: leadsName(person.unitId) })) : []),
    ])
    const eigen = files.get('eigen')
    if (eigen) this.etags.set('eigen', eigen.item.eTag)
    const inbox = from.flatMap((u) =>
      (['post', 'leads'] as const).flatMap((k) => {
        const f = files.get(`${k}:${u}`)
        return f ? [{ from: u, bundle: f.data }] : []
      }),
    )
    this.mark('')
    return { org, rounds: assemble(org, person.unitId, eigen?.data, inbox) }
  }

  /** Änderungen schreiben: Organisation (nur Verwaltung) und die Dateien der eigenen Einheit, nur was sich geändert hat */
  async save(prev: State, next: State) {
    if (prev.org !== next.org && this.orgDrive) {
      const item = await writeJson(this.token, this.orgDrive, 'org.json', next.org, this.etags.get('org'))
      this.etags.set('org', item.eTag)
    }
    if (prev.rounds === next.rounds) return
    const person: Person | undefined = next.org.people.find((p) => p.id === this.me)
    const drive = person && this.dir?.units[person.unitId]
    if (!person || !drive) throw new Error('no container for unit')
    const files: Files = publish(next, person.unitId)
    const todo: { key: string; name: string; data: Bundle; readers?: string[] }[] = [{ key: 'eigen', name: 'eigen.json', data: files.eigen }]
    const peopleOf = (unitId: string, leadsOnly = false) => next.org.people.filter((p) => p.unitId === unitId && (!leadsOnly || p.lead)).map((p) => p.id)
    for (const [to, data] of Object.entries(files.post)) todo.push({ key: `post:${to}`, name: postName(to), data, readers: peopleOf(to) })
    for (const [to, data] of Object.entries(files.leads)) todo.push({ key: `leads:${to}`, name: leadsName(to), data, readers: peopleOf(to, true) })
    for (const f of todo) {
      const json = JSON.stringify(f.data)
      if (this.written.get(f.key) === json) continue
      const item = await writeJson(this.token, drive, f.name, f.data, f.key === 'eigen' ? this.etags.get('eigen') : undefined)
      if (f.key === 'eigen') this.etags.set('eigen', item.eTag)
      this.written.set(f.key, json)
      if (f.readers) {
        const done = this.shared.get(f.key) ?? new Set()
        const add = f.readers.filter((id) => !done.has(id))
        if (add.length) {
          await share(this.token, drive, item.id, add)
          for (const id of add) done.add(id)
          this.shared.set(f.key, done)
        }
      }
    }
  }
}

/** Konflikt: jemand anderes hat dieselbe Datei inzwischen geändert */
export const isConflict = (e: unknown) => e instanceof GraphError && e.status === 412
