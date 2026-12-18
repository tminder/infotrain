// App-Registrierung in Microsoft Entra (D-076). Die Client-ID ist nicht geheim, sie steht in jeder Anmeldung.
// App „Infotrain (Test)“ im Test-Tenant, mehrmandantenfähig. Leer: Die App zeigt „noch nicht eingerichtet“.
export const CLIENT_ID = '6bdc626d-e4c9-47b6-a0ca-69cb5cbcf386'

// Nur Firmenkonten (D-073), aus jeder Firma: Kundenfirmen melden sich mit ihrem eigenen Tenant an.
export const AUTHORITY = 'https://login.microsoftonline.com/organizations'

// Delegierte Berechtigungen, immer im Namen der angemeldeten Person (D-068): eigenes Profil und
// Gruppen mit Besitzern und Mitgliedern für die Einheiten (D-077, braucht die Zustimmung eines Admins).
// FileStorageContainer.Selected: Ablage in SharePoint Embedded (D-078), nur in Containern, in denen die Person Mitglied ist.
// User.ReadBasic.All: Name und Anmeldename der Mitglieder; GroupMember.Read.All allein liefert nur deren ID.
export const SCOPES = ['User.Read', 'User.ReadBasic.All', 'GroupMember.Read.All', 'FileStorageContainer.Selected']

// Nur für den Vorschlag der Hierarchie aus den Vorgesetzten (D-080), erst beim Klick verlangt: Das Feld „Vorgesetzte/r“
// anderer Personen liest Graph erst mit User.Read.All (delegiert, Zustimmung eines Admins). Ohne diese Zustimmung
// funktioniert alles andere wie bisher.
export const MANAGER_SCOPES = ['User.Read.All']

// Container-Typ von Infotrain in SharePoint Embedded (D-078), Test-Typ „Infotrain Test“ im Test-Tenant.
// Leer: Die Teams-App speichert im Browser (S-025).
const CONTAINER_TYPE = '72a0bbba-f3b6-44ff-8547-17156d2c2796'
// Im Build für die Oberflächen-Tests setzt der Test den Container-Typ selbst und baut SharePoint Embedded nach (S-023).
// Ohne Angabe speichern die Tests im Browser.
export const containerType = (): string =>
  import.meta.env.MODE === 'e2e' ? (sessionStorage.getItem('it:fakeContainerType') ?? '') : CONTAINER_TYPE

// Name des Containers mit Organisationsstruktur und Verzeichnis der Container (legt scripts/spe-setup.mjs an)
export const ORG_CONTAINER = 'Infotrain Organisation'
