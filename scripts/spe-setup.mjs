// Einrichtung von SharePoint Embedded für Infotrain (D-078). Läuft bei der Firma auf dem Computer eines Admins,
// nie auf einem Server von Infotrain. Container anlegen geht nur mit einem vertraulichen Client (Client-Geheimnis),
// darum dieses Skript statt eines Knopfs in der App.
//
// Was es tut (mehrfach ausführbar):
// 1. Container-Typ im Tenant registrieren
// 2. Container „Infotrain Organisation“ anlegen; die oberste Einheit und ORGANIZERS dürfen ihn verwalten, alle Personen lesen
// 3. Für jede Einheit aus org.json einen Container anlegen; ihre Personen dürfen ihn lesen und schreiben, sonst niemand
// 4. container.json (Einheit → Container) in den Container der Organisation schreiben
//
// Aufruf (Node 22):
//   TENANT_ID=… CLIENT_SECRET=… CONTAINER_TYPE_ID=… ORGANIZERS=eva.roth@firma.ch,claudia.keller@firma.ch node scripts/spe-setup.mjs
// Beim ersten Mal gibt es noch keine Organisationsstruktur: In Infotrain die oberste Einheit wählen, dann nochmals ausführen.
// Danach jedes Mal ausführen, wenn Einheiten dazukommen oder Personen wechseln.

const env = (k, fallback) => {
  const v = process.env[k] ?? fallback
  if (!v) {
    console.error(`Fehlt: ${k}`)
    process.exit(1)
  }
  return v
}
const TENANT = env('TENANT_ID')
const CLIENT_ID = env('CLIENT_ID', '6bdc626d-e4c9-47b6-a0ca-69cb5cbcf386')
const SECRET = env('CLIENT_SECRET')
const TYPE = env('CONTAINER_TYPE_ID')
const ORGANIZERS = env('ORGANIZERS')
  .split(',')
  .map((x) => x.trim().toLowerCase())
  .filter(Boolean)
const ORG_NAME = 'Infotrain Organisation'
const G = 'https://graph.microsoft.com/v1.0'

async function token() {
  const r = await fetch(`https://login.microsoftonline.com/${TENANT}/oauth2/v2.0/token`, {
    method: 'POST',
    body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: SECRET, grant_type: 'client_credentials', scope: 'https://graph.microsoft.com/.default' }),
  })
  const j = await r.json()
  if (!r.ok) throw new Error(`Anmeldung fehlgeschlagen: ${j.error_description ?? j.error}`)
  return j.access_token
}
const TOKEN = await token()

// Anwendungsberechtigungen im Token prüfen: Ohne Admin-Zustimmung fehlen sie, und Graph antwortet nur mit 401
const roles = JSON.parse(Buffer.from(TOKEN.split('.')[1], 'base64url').toString()).roles ?? []
const NEEDED = ['FileStorageContainer.Selected', 'FileStorageContainerTypeReg.Selected']
const lacking = NEEDED.filter((r) => !roles.includes(r))
if (lacking.length) {
  console.error(`Im Token fehlen die Anwendungsberechtigungen: ${lacking.join(', ')}`)
  console.error('In Entra bei der App unter API-Berechtigungen als Anwendungsberechtigung (nicht delegiert) hinzufügen')
  console.error('und „Administratorzustimmung erteilen“ klicken. Danach einige Minuten warten und nochmals ausführen.')
  process.exit(1)
}
console.log(`Anmeldung ok, Berechtigungen: ${roles.join(', ')}`)

async function graph(method, path, body, ok = []) {
  const r = await fetch(path.startsWith('https://') ? path : G + path, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  })
  if (r.status === 204) return null
  const text = await r.text()
  const data = text ? JSON.parse(text) : null
  if (!r.ok && !ok.includes(r.status)) throw new Error(`${method} ${path}: ${r.status} ${data?.error?.code ?? ''} ${data?.error?.message ?? text}`)
  return r.ok ? data : null
}
const all = async (path) => {
  const out = []
  for (let next = path; next; ) {
    const page = await graph('GET', next)
    out.push(...page.value)
    next = page['@odata.nextLink']
  }
  return out
}

// 1. Registrieren: Infotrain darf im Namen von Personen (delegiert) und als Skript (App) auf die Container zugreifen
await graph('PUT', `/storage/fileStorage/containerTypeRegistrations/${TYPE}`, {
  applicationPermissionGrants: [{ appId: CLIENT_ID, delegatedPermissions: ['full'], applicationPermissions: ['full'] }],
}).catch((e) => {
  console.error(`Registrierung des Container-Typs fehlgeschlagen: ${e.message}`)
  console.error('Prüfen: CONTAINER_TYPE_ID stimmt, der Container-Typ gehört zu dieser App (OwningApplicationId), TENANT_ID ist der Tenant des Container-Typs.')
  process.exit(1)
})
console.log('Container-Typ registriert')

// Eine frische Registrierung greift erst nach einigen Minuten; bis dahin antwortet Graph mit 403
async function listContainers() {
  const path = `/storage/fileStorage/containers?$filter=containerTypeId eq ${TYPE}&$select=id,displayName,description`
  for (let attempt = 1; ; attempt++) {
    try {
      return await all(path)
    } catch (e) {
      if (!String(e.message).includes(': 403 ') || attempt >= 10) {
        if (String(e.message).includes(': 403 '))
          console.error('Die Registrierung greift noch nicht. In einigen Minuten nochmals ausführen; bleibt der Fehler, die ganze Ausgabe an Claude schicken.')
        throw e
      }
      console.log(`Registrierung greift noch nicht, neuer Versuch in 30 Sekunden (${attempt}/9)`)
      await new Promise((r) => setTimeout(r, 30_000))
    }
  }
}
const containers = await listContainers()
async function ensure(displayName, description) {
  const found = containers.find((c) => (description ? c.description === description : c.displayName === displayName))
  if (found) return found.id
  const c = await graph('POST', '/storage/fileStorage/containers', { displayName, description: description ?? '', containerTypeId: TYPE })
  // Neue Container sind inaktiv und würden sonst nach 24 Stunden gelöscht
  await graph('POST', `/storage/fileStorage/containers/${c.id}/activate`, undefined, [400, 409])
  containers.push({ id: c.id, displayName, description })
  console.log(`Container angelegt: ${displayName}`)
  return c.id
}

/** Mitglieder eines Containers auf den Sollzustand bringen: { upn: rolle } */
async function syncMembers(id, label, want) {
  const have = await all(`/storage/fileStorage/containers/${id}/permissions`)
  for (const p of have) {
    const upn = p.grantedToV2?.user?.userPrincipalName?.toLowerCase()
    if (!upn) continue
    const role = want.get(upn)
    if (!role) {
      await graph('DELETE', `/storage/fileStorage/containers/${id}/permissions/${p.id}`)
      console.log(`  ${label}: ${upn} entfernt`)
    } else if (!p.roles.includes(role)) {
      await graph('PATCH', `/storage/fileStorage/containers/${id}/permissions/${p.id}`, { roles: [role] })
      console.log(`  ${label}: ${upn} → ${role}`)
    }
    want.delete(upn)
  }
  for (const [upn, role] of want) {
    await graph('POST', `/storage/fileStorage/containers/${id}/permissions`, { roles: [role], grantedToV2: { user: { userPrincipalName: upn } } })
    console.log(`  ${label}: ${upn} als ${role}`)
  }
}

// 2. Container der Organisation
const orgId = await ensure(ORG_NAME)
const orgFile = await graph('GET', `/drives/${orgId}/root:/org.json:/content`, undefined, [404])
const org = orgFile ?? { units: [], people: [] }
const upnOf = (p) => p.upn?.toLowerCase()
const orgWant = new Map(org.people.filter(upnOf).map((p) => [upnOf(p), 'reader']))
// Verwaltung (D-011): alle Personen der obersten Einheit, dazu ORGANIZERS (z. B. wer die Einrichtung macht)
const top = org.units.find((u) => u.parentId === null)
for (const p of org.people) if (top && p.unitId === top.id && upnOf(p)) orgWant.set(upnOf(p), 'manager')
for (const o of ORGANIZERS) orgWant.set(o, 'manager')
await syncMembers(orgId, ORG_NAME, orgWant)

// 3. Ein Container pro Einheit, nur ihre Personen sind Mitglied
const units = {}
for (const u of org.units) {
  const id = await ensure(`Infotrain · ${u.name}`, u.id)
  units[u.id] = id
  const want = new Map(org.people.filter((p) => p.unitId === u.id && upnOf(p)).map((p) => [upnOf(p), 'writer']))
  await syncMembers(id, u.name, want)
}
const missing = org.people.filter((p) => !upnOf(p))
if (missing.length) console.warn(`Ohne Anmeldename, nicht berechtigt: ${missing.map((p) => p.name).join(', ')} (in Infotrain „Aus Entra aktualisieren“ bzw. „Aus Gruppen aktualisieren“)`)

// 4. Verzeichnis der Container
await graph('PUT', `/drives/${orgId}/root:/container.json:/content`, { org: orgId, units })
console.log(orgFile ? `Fertig: ${org.units.length} Einheiten` : 'Fertig. Jetzt in Infotrain die oberste Einheit wählen und das Skript danach nochmals ausführen.')
