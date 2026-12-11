import { capitalize } from '../utils/format'

const COLORS = {
  concert: 'bg-rose-100 text-rose-800',
  conference: 'bg-sky-100 text-sky-800',
  sports: 'bg-emerald-100 text-emerald-800',
  theatre: 'bg-amber-100 text-amber-900',
  other: 'bg-stone-200 text-stone-800',
}

export default function CategoryBadge({ category }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${COLORS[category] || COLORS.other}`}>
      {capitalize(category)}
    </span>
  )
}
