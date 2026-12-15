// App-Registrierung in Microsoft Entra (D-076). Die Client-ID ist nicht geheim, sie steht in jeder Anmeldung.
// App „Infotrain (Test)“ im Test-Tenant, mehrmandantenfähig. Leer: Die App zeigt „noch nicht eingerichtet“.
export const CLIENT_ID = '6bdc626d-e4c9-47b6-a0ca-69cb5cbcf386'

// Nur Firmenkonten (D-073), aus jeder Firma: Kundenfirmen melden sich mit ihrem eigenen Tenant an.
export const AUTHORITY = 'https://login.microsoftonline.com/organizations'

// Delegierte Berechtigungen, immer im Namen der angemeldeten Person (D-068). Für den Anfang nur das eigene Profil.
export const SCOPES = ['User.Read']
