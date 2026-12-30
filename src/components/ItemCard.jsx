import { Calendar, MapPin, Package } from 'lucide-react'
import { imageUrl } from '../lib/api'
import { Link } from '../lib/router'
import { Badge } from './ui'

export const formatDate = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export function ItemImage({ item, className = '' }) {
  return item.image_path ? (
    <img src={imageUrl(item.image_path)} alt={item.title} loading="lazy" className={`object-cover ${className}`} />
  ) : (
    <div className={`grid place-items-center bg-ink/5 text-ink/30 ${className}`}>
      <Package className="size-10" aria-label="No photo" />
    </div>
  )
}

export default function ItemCard({ item, footer }) {
  return (
    <article className="hang-tag enter pt-7 transition hover:-translate-y-0.5 hover:border-ink/40">
      <Link to={`/items/${item.id}`} className="block">
        <ItemImage item={item} className="aspect-[4/3] w-full" />
        <div className="space-y-1.5 p-4">
          <div className="flex flex-wrap gap-2">
            <Badge value={item.type} />
            {item.status !== 'open' && <Badge value={item.status} />}
          </div>
          <h3 className="break-words text-lg font-semibold">{item.title}</h3>
          <p className="flex items-center gap-1.5 text-ink/70"><MapPin className="size-4 shrink-0" aria-hidden /><span className="truncate">{item.location}</span></p>
          <p className="flex items-center gap-1.5 text-ink/70"><Calendar className="size-4 shrink-0" aria-hidden />{formatDate(item.event_date)}</p>
        </div>
      </Link>
      {footer && <div className="border-t border-dashed border-ink/20 p-3">{footer}</div>}
    </article>
  )
}

export const ItemGrid = ({ children }) => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
)
