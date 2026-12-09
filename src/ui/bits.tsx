import { ArrowDown, ArrowUp, MessageCircleQuestion } from 'lucide-react'
import { t } from '../i18n'
import type { Kind } from '../lib/model'

export function KindBadge({ kind }: { kind: Kind }) {
  const Icon = kind === 'up' ? ArrowUp : kind === 'down' ? ArrowDown : MessageCircleQuestion
  return (
    <span className={`kind k-${kind}`}>
      <Icon size={14} aria-hidden="true" />
      {t(`kind_${kind}`)}
    </span>
  )
}
