// Formatierten Text anzeigen (D-021): fett, kursiv, Aufzählungen, Links. Ohne eigenes HTML, nur React-Elemente.
import { Fragment, type ReactNode } from 'react'
import { parseBlocks, type Inline } from '../lib/markdown'

/** tail: steht direkt nach dem ersten Absatz (z. B. „· Name“), nicht erst nach den Unterpunkten */
export function Md({ text, tail }: { text: string; tail?: ReactNode }) {
  const blocks = parseBlocks(text)
  const tailAt = Math.max(0, blocks.findIndex((b) => b.t === 'p'))
  return (
    <>
      {blocks.map((b, i) =>
        b.t === 'p' ? (
          <Fragment key={i}>
            {i > 0 && <br />}
            {b.lines.map((l, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                <Inlines xs={l} />
              </Fragment>
            ))}
            {i === tailAt && tail}
          </Fragment>
        ) : (
          <ul key={i} className="md-list">
            {b.items.map((it, j) => (
              <li key={j}>
                <Inlines xs={it} />
              </li>
            ))}
          </ul>
        ),
      )}
      {blocks[tailAt]?.t !== 'p' && tail}
    </>
  )
}

function Inlines({ xs }: { xs: Inline[] }) {
  return (
    <>
      {xs.map((x, i) =>
        x.t === 'text' ? (
          <Fragment key={i}>{x.v}</Fragment>
        ) : x.t === 'b' ? (
          <strong key={i}>
            <Inlines xs={x.c} />
          </strong>
        ) : x.t === 'i' ? (
          <em key={i}>
            <Inlines xs={x.c} />
          </em>
        ) : x.t === 'a' ? (
          // Links öffnen in neuem Tab, ohne Vorschau und ohne Herkunftsangabe (Z-2)
          <a key={i} href={x.href} target="_blank" rel="noopener noreferrer nofollow" referrerPolicy="no-referrer">
            <Inlines xs={x.c} />
          </a>
        ) : null,
      )}
    </>
  )
}
