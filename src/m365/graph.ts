// Microsoft Graph im Namen der angemeldeten Person (D-068). Jeder Aufruf kostet bei SharePoint Embedded Geld (D-069):
// darum Abfragen bündeln ($batch, bis 20 Anfragen pro Aufruf) und nur laden, was gebraucht wird.
const GRAPH = 'https://graph.microsoft.com/v1.0'

export type Token = () => Promise<string>

export class GraphError extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function check(r: Response): Promise<Response> {
  if (r.ok) return r
  let code = String(r.status)
  let msg = r.statusText
  try {
    const body = (await r.json()) as { error?: { code?: string; message?: string } }
    code = body.error?.code ?? code
    msg = body.error?.message ?? msg
  } catch {
    /* kein JSON */
  }
  throw new GraphError(r.status, code, `${code}: ${msg}`)
}

export async function graph<T>(token: Token, path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${await token()}`)
  if (init.body && typeof init.body === 'string' && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  const r = await check(await fetch(path.startsWith('https://') ? path : GRAPH + path, { ...init, headers }))
  return (r.status === 204 ? undefined : await r.json()) as T
}

/** Alle Seiten einer Liste (`value` + `@odata.nextLink`) */
export async function graphAll<T>(token: Token, path: string): Promise<T[]> {
  const out: T[] = []
  for (let next: string | undefined = path; next; ) {
    const page: { value: T[]; '@odata.nextLink'?: string } = await graph(token, next)
    out.push(...page.value)
    next = page['@odata.nextLink']
  }
  return out
}

export type BatchRequest = { id: string; method?: 'GET'; url: string }
export type BatchResponse = { id: string; status: number; body: unknown }

/** Mehrere GET-Anfragen gebündelt: 20 pro Aufruf statt einer pro Anfrage */
export async function batch(token: Token, requests: BatchRequest[]): Promise<Map<string, BatchResponse>> {
  const out = new Map<string, BatchResponse>()
  for (let i = 0; i < requests.length; i += 20) {
    const chunk = requests.slice(i, i + 20).map((r) => ({ method: 'GET', ...r }))
    const res: { responses: BatchResponse[] } = await graph(token, '/$batch', { method: 'POST', body: JSON.stringify({ requests: chunk }) })
    for (const r of res.responses) out.set(r.id, r)
  }
  return out
}

export type Me = { id: string; displayName: string; mail: string | null; userPrincipalName: string; jobTitle: string | null }

export const fetchMe = (token: Token) => graph<Me>(token, '/me?$select=id,displayName,mail,userPrincipalName,jobTitle')
