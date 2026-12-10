// Der Editor (Tiptap, D-020) wird erst geladen, wenn jemand schreibt: Der Bericht allein bleibt klein und schnell.
import { lazy, Suspense, type ComponentProps } from 'react'

const Editor = lazy(() => import('./PointsEditor').then((m) => ({ default: m.PointsEditor })))

export function LazyEditor(props: ComponentProps<typeof Editor>) {
  return (
    <Suspense fallback={<div className="editor loading" aria-busy="true" />}>
      <Editor {...props} />
    </Suspense>
  )
}
