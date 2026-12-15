// App-Registrierung in Microsoft Entra (D-076). Die Client-ID ist nicht geheim, sie steht in jeder Anmeldung.
// Leer: Die Teams-App zeigt „noch nicht eingerichtet“. Eintragen, sobald die Registrierung im Test-Tenant steht.
export const CLIENT_ID = ''

// Nur Firmenkonten (D-073), aus jeder Firma: Kundenfirmen melden sich mit ihrem eigenen Tenant an.
export const AUTHORITY = 'https://login.microsoftonline.com/organizations'

// Delegierte Berechtigungen, immer im Namen der angemeldeten Person (D-068). Für den Anfang nur das eigene Profil.
export const SCOPES = ['User.Read']
