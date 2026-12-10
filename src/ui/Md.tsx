// Formatierten Text anzeigen (D-021): fett, kursiv, Aufzählungen, Links. Ohne eigenes HTML, nur React-Elemente.
import { Fragment } from 'react'
import { parseBlocks, type Inline } from '../lib/markdown'

export function Md({ text }: { text: string }) {
  const blocks = parseBlocks(text)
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
