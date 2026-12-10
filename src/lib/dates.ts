// Datum im Schweizer Format (D-035): Anzeige und Eingabe TT.MM.JJJJ, gespeichert als JJJJ-MM-TT.

/** JJJJ-MM-TT → TT.MM.JJJJ */
export function toSwiss(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  return m ? `${m[3]}.${m[2]}.${m[1]}` : ''
}

/**
 * TT.MM.JJJJ (auch T.M.JJ, mit Punkt, Komma, Strich oder Schrägstrich) → JJJJ-MM-TT.
 * `null` bei ungültigem Datum (z. B. 31.02.).
 */
export function fromSwiss(text: string): string | null {
  const m = /^\s*(\d{1,2})[.,/-](\d{1,2})[.,/-](\d{2}|\d{4})\s*$/.exec(text)
  if (!m) return null
  const [d, mo] = [Number(m[1]), Number(m[2])]
  const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])
  const date = new Date(Date.UTC(y, mo - 1, d))
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}
