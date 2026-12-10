// Der Editor (Tiptap, D-020) wird erst geladen, wenn jemand schreibt: Der Bericht allein bleibt klein und schnell.
import { lazy, Suspense, type ComponentProps } from 'react'
import { Md } from './Md'

const Editor = lazy(() => import('./PointsEditor').then((m) => ({ default: m.PointsEditor })))

export function LazyEditor(props: ComponentProps<typeof Editor>) {
  // Bis der Editor geladen ist, stehen die Punkte schon da: kein leerer Bericht
  const fallback = (
    <div className="editor loading" aria-busy="true">
      <div className="points-editor">
        {props.initial.map((p) => (
          <div key={p.id} className="loading-point">
            <Md text={p.text} />
          </div>
        ))}
      </div>
    </div>
  )
  return (
    <Suspense fallback={fallback}>
      <Editor {...props} />
    </Suspense>
  )
}
