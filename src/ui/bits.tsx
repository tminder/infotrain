import { ArrowDown, ArrowUp } from 'lucide-react'
import { t } from '../i18n'
import type { Direction } from '../lib/model'

/** Sammelrunde (nach oben) oder Verteilrunde (nach unten), D-012 */
export function DirBadge({ dir }: { dir: Direction }) {
  const Icon = dir === 'up' ? ArrowUp : ArrowDown
  return (
    <span className={`kind k-${dir}`}>
      <Icon size={14} aria-hidden="true" />
      {t(`dir_${dir}`)}
    </span>
  )
}
