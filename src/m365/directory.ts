// Gruppen und ihre Personen aus dem Verzeichnis der Firma (D-077). Braucht GroupMember.Read.All und User.ReadBasic.All (delegiert).
import { store } from '../lib/store'
import { t } from '../i18n'
import type { Org } from '../lib/model'
import { locksOut, managerUnits, withUndo, syncFromGroups, type DirPerson, type DirUser, type GroupNode, type GroupRoster, type SyncNote } from '../lib/structure'
import { batch, graphAll, type Token } from './graph'

export type Group = { id: string; displayName: string; team: boolean }

type RawGroup = { id: string; displayName: string; resourceProvisioningOptions?: string[] }
type RawUser = { id: string; displayName: string | null; userPrincipalName?: string }

// Gruppen, die Viva Engage selbst anlegt, sind keine Einheiten. Graph v1.0 kennzeichnet sie nicht, darum am Namen.
const SYSTEM_GROUP = /^(All Company|Group for Answers in Viva Engage\b.*DO NOT DELETE.*)$/i

/** Alle Microsoft-365-Gruppen der Firma (jedes Team ist eine) ohne Systemgruppen, nach Name */
export async function listGroups(token: Token): Promise<Group[]> {
  const raw = await graphAll<RawGroup>(token, "/groups?$filter=groupTypes/any(c:c eq 'Unified')&$select=id,displayName,resourceProvisioningOptions&$top=999")
  return raw
    .filter((g) => !SYSTEM_GROUP.test(g.displayName))
    .map((g) => ({ id: g.id, displayName: g.displayName, team: !!g.resourceProvisioningOptions?.includes('Team') }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName))
}

const users = (body: unknown): DirUser[] =>
  ((body as { value?: RawUser[] })?.value ?? []).map((u) => ({ id: u.id, name: u.displayName ?? u.id, ...(u.userPrincipalName ? { upn: u.userPrincipalName } : {}) }))

/** Besitzer und Mitglieder mehrerer Gruppen in einem gebündelten Aufruf je 10 Gruppen. Fehlt eine Gruppe, fehlt sie im Ergebnis. */
export async function loadRoster(token: Token, groupIds: string[]): Promise<GroupRoster> {
  const sel = 'microsoft.graph.user?$select=id,displayName,userPrincipalName&$top=999'
  const res = await batch(
    token,
    groupIds.flatMap((g, i) => [
      { id: `o${i}`, url: `/groups/${g}/owners/${sel}` },
      { id: `m${i}`, url: `/groups/${g}/members/${sel}` },
    ]),
  )
  const out: GroupRoster = {}
  groupIds.forEach((g, i) => {
    const o = res.get(`o${i}`)
    const m = res.get(`m${i}`)
    if (o?.status === 200 && m?.status === 200) out[g] = { owners: users(o.body), members: users(m.body) }
  })
  return out
}

/** Die Änderung würde die angemeldete Person aus der Verwaltung aussperren und wurde nicht gespeichert */
export class LockoutError extends Error {
  constructor() {
    super(t('m365_lockout'))
  }
}

/** Neue Organisationsstruktur speichern, ausser sie sperrt die Person aus, die sie macht (D-011) */
function commit(make: (org: Org) => { org: Org; notes: SyncNote[] }): SyncNote[] {
  const s = store.get()
  const r = make(s.org)
  const me = store.viewAs()
  if (store.connected() && locksOut(s.org, r.org, me)) throw new LockoutError()
  // Zum Zurückstellen den Stand davor mitspeichern (D-081)
  store.set((x) => ({ ...x, org: withUndo(s.org, r.org, me, new Date().toISOString()) }))
  return r.notes
}

/** Gruppen neu lesen und die Organisationsstruktur danach ausrichten */
export async function applyGroups(token: Token, nodes: GroupNode[]): Promise<SyncNote[]> {
  const roster = await loadRoster(
    token,
    nodes.map((n) => n.group),
  )
  return commit((org) => syncFromGroups(org, nodes, roster))
}

/**
 * Alle aktiven Personen mit Abteilung und Vorgesetzter oder Vorgesetztem aus Entra (D-080), als Liste mit Seiten.
 * Braucht User.Read.All; fehlt die Zustimmung, antwortet Graph mit 403.
 */
export async function loadPeople(token: Token): Promise<DirPerson[]> {
  type Raw = RawUser & { department?: string | null; accountEnabled?: boolean | null; manager?: { id?: string } | null }
  const raw = await graphAll<Raw>(token, '/users?$select=id,displayName,userPrincipalName,department,accountEnabled&$expand=manager($select=id)&$top=100')
  return raw
    .filter((u) => u.accountEnabled !== false)
    .map((u) => ({
      id: u.id,
      name: u.displayName ?? u.id,
      ...(u.userPrincipalName ? { upn: u.userPrincipalName } : {}),
      ...(u.department ? { department: u.department } : {}),
      ...(u.manager?.id ? { manager: u.manager.id } : {}),
    }))
}

/** Aufbau aus den Vorgesetzten übernehmen oder neu lesen (D-080). Stabsstellen, Sekretariat und Stufen bleiben. */
export function applyPeople(people: DirPerson[], top: string, merged: string[]): void {
  commit((org) => {
    const staff = new Set(org.units.filter((u) => u.staff).map((u) => u.id))
    const { nodes, roster } = managerUnits(people, top, merged, staff)
    return syncFromGroups({ ...org, merged }, nodes, roster)
  })
}
