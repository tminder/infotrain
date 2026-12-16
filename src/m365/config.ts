// App-Registrierung in Microsoft Entra (D-076). Die Client-ID ist nicht geheim, sie steht in jeder Anmeldung.
// App „Infotrain (Test)“ im Test-Tenant, mehrmandantenfähig. Leer: Die App zeigt „noch nicht eingerichtet“.
export const CLIENT_ID = '6bdc626d-e4c9-47b6-a0ca-69cb5cbcf386'

// Nur Firmenkonten (D-073), aus jeder Firma: Kundenfirmen melden sich mit ihrem eigenen Tenant an.
export const AUTHORITY = 'https://login.microsoftonline.com/organizations'

// Delegierte Berechtigungen, immer im Namen der angemeldeten Person (D-068): eigenes Profil und
// Gruppen mit Besitzern und Mitgliedern für die Einheiten (D-077, braucht die Zustimmung eines Admins).
// FileStorageContainer.Selected: Ablage in SharePoint Embedded (D-078), nur in Containern, in denen die Person Mitglied ist.
export const SCOPES = ['User.Read', 'GroupMember.Read.All', 'FileStorageContainer.Selected']

// Container-Typ von Infotrain in SharePoint Embedded (D-078). Leer: Die Teams-App speichert noch im Browser (S-025).
const CONTAINER_TYPE = ''
// Im Build für die Oberflächen-Tests kann der Test einen Container-Typ setzen und SharePoint Embedded nachbauen (S-023)
export const containerType = (): string =>
  (import.meta.env.MODE === 'e2e' ? sessionStorage.getItem('it:fakeContainerType') : null) ?? CONTAINER_TYPE

// Name des Containers mit Organisationsstruktur und Verzeichnis der Container (legt scripts/spe-setup.mjs an)
export const ORG_CONTAINER = 'Infotrain Organisation'
