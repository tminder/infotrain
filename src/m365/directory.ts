// Gruppen und ihre Personen aus dem Verzeichnis der Firma (D-077). Braucht GroupMember.Read.All und User.ReadBasic.All (delegiert).
import { store } from '../lib/store'
import { suggestFromManagers, syncFromGroups, type DirUser, type GroupNode, type GroupRoster, type Managers, type Suggestion, type SyncNote } from '../lib/structure'
import { batch, graphAll, type Token } from './graph'

/** `system`: von Microsoft angelegte Gruppe, keine Einheit (Viva Engage: „All Company“, „Group for Answers …“) */
export type Group = { id: string; displayName: string; team: boolean; system?: boolean }

type RawGroup = { id: string; displayName: string; resourceProvisioningOptions?: string[] }
type RawUser = { id: string; displayName: string | null; userPrincipalName?: string }

// Gruppen, die Viva Engage selbst anlegt. Graph v1.0 kennzeichnet sie nicht, darum am Namen.
const SYSTEM_GROUP = /^(All Company|Group for Answers in Viva Engage\b.*DO NOT DELETE.*)$/i

/** Alle Microsoft-365-Gruppen der Firma (jedes Team ist eine), nach Name */
export async function listGroups(token: Token): Promise<Group[]> {
  const raw = await graphAll<RawGroup>(token, "/groups?$filter=groupTypes/any(c:c eq 'Unified')&$select=id,displayName,resourceProvisioningOptions&$top=999")
  return raw
    .map((g) => ({
      id: g.id,
      displayName: g.displayName,
      team: !!g.resourceProvisioningOptions?.includes('Team'),
      ...(SYSTEM_GROUP.test(g.displayName) ? { system: true } : {}),
    }))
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

/** Gruppen neu lesen und die Organisationsstruktur danach ausrichten */
export async function applyGroups(token: Token, nodes: GroupNode[]): Promise<SyncNote[]> {
  const roster = await loadRoster(
    token,
    nodes.map((n) => n.group),
  )
  let notes: SyncNote[] = []
  store.set((s) => {
    const r = syncFromGroups(s.org, nodes, roster)
    notes = r.notes
    return { ...s, org: r.org }
  })
  return notes
}

/**
 * Vorgesetzte aller Personen aus Entra (D-080): eine Liste mit Seiten statt eines Aufrufs pro Person. Personen ohne
 * Eintrag fehlen im Ergebnis. Braucht User.Read.All; fehlt die Zustimmung, antwortet Graph mit 403.
 */
export async function loadManagers(token: Token): Promise<Managers> {
  const raw = await graphAll<{ id: string; manager?: { id?: string } | null }>(token, '/users?$select=id&$expand=manager($select=id)&$top=100')
  const out: Managers = {}
  for (const u of raw) if (u.manager?.id) out[u.id] = u.manager.id
  return out
}

/** Vorschlag für die Hierarchie: alle Gruppen mit Besitzern und Mitgliedern, Vorgesetzte der Besitzer (D-080) */
export async function suggestGroups(token: Token, managerToken: Token, groups: Group[], existing: GroupNode[]): Promise<Suggestion[]> {
  const roster = await loadRoster(
    token,
    groups.filter((g) => !g.system).map((g) => g.id),
  )
  const managers = await loadManagers(managerToken)
  return suggestFromManagers(
    existing,
    groups.map((g) => ({ id: g.id, name: g.displayName, ...(g.system ? { system: true } : {}) })),
    roster,
    managers,
  )
}
