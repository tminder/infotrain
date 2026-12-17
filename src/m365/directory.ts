// Gruppen und ihre Personen aus dem Verzeichnis der Firma (D-077). Braucht GroupMember.Read.All und User.ReadBasic.All (delegiert).
import { store } from '../lib/store'
import { syncFromGroups, type DirUser, type GroupNode, type GroupRoster, type SyncNote } from '../lib/structure'
import { batch, graphAll, type Token } from './graph'

export type Group = { id: string; displayName: string; team: boolean }

type RawGroup = { id: string; displayName: string; resourceProvisioningOptions?: string[] }
type RawUser = { id: string; displayName: string | null; userPrincipalName?: string }

/** Alle Microsoft-365-Gruppen der Firma (jedes Team ist eine), nach Name */
export async function listGroups(token: Token): Promise<Group[]> {
  const raw = await graphAll<RawGroup>(token, "/groups?$filter=groupTypes/any(c:c eq 'Unified')&$select=id,displayName,resourceProvisioningOptions&$top=999")
  return raw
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
