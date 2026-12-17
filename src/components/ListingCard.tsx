import { Link } from 'react-router-dom'
import { BadgeCheck, MapPin, Truck } from 'lucide-react'
import { VILLAGE_BY_ID, unitLabel } from '../lib/data'
import { distanceKm, perKgPrice } from '../lib/listing'
import { freeQty, useApp, useL } from '../lib/store'
import { money, timeAgo } from '../lib/format'
import { Stars, cx } from './ui'

export function Distance({ km, className }: { km: number; className?: string }) {
  const L = useL()
  return (
    <span className={cx('whitespace-nowrap', className)}>
      <MapPin size={12} className="inline -mt-0.5" />{' '}
      {km < 1 ? L('in your village', 'మీ ఊరిలో') : L(`about ${km} km`, `సుమారు ${km} కి.మీ`)}
    </span>
  )
}

export default function ListingCard({ listingId, fromVillageId }: { listingId: string; fromVillageId: string }) {
  const { state, findCrop } = useApp()
  const L = useL()
  const listing = state.listings.find((l) => l.id === listingId)
  if (!listing) return null
  const crop = findCrop(listing.cropId)
  const seller = state.users.find((u) => u.id === listing.sellerId)
  const village = VILLAGE_BY_ID[listing.villageId]
  if (!crop || !seller || !village) return null
  const km = distanceKm(fromVillageId, listing.villageId)
  const free = freeQty(listing)
  const perKg = listing.unit === 'kg' ? null : perKgPrice(listing)

  return (
    <Link to={`/b/listing/${listing.id}`} className="card group flex gap-3.5 overflow-hidden p-3 transition duration-200 hover:border-leaf-300 hover:shadow-lift">
      <div className="relative h-[96px] w-[96px] shrink-0 overflow-hidden rounded-2xl bg-stone-100 ring-1 ring-black/5">
        <img src={listing.photos[0]} alt={crop.nameEn} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/50 via-transparent to-transparent" />
        <span className="absolute bottom-1.5 left-1.5 rounded-lg bg-white/95 px-1.5 py-0.5 text-[10px] font-extrabold leading-tight text-leaf-900 shadow-sm backdrop-blur">
          {money(listing.price)}<span className="font-medium text-stone-500">/{unitLabel(listing.unit, state.lang)}</span>
        </span>
      </div>
      <div className="min-w-0 flex-1 py-0.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate text-[15px] font-extrabold leading-tight tracking-[-0.015em] text-stone-900">
            {state.lang === 'te' ? crop.nameTe : crop.nameEn}
          </h3>
          {listing.delivery.enabled && (
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-leaf-50 text-leaf-700 ring-1 ring-inset ring-leaf-100">
              <Truck size={13} />
            </span>
          )}
        </div>
        <p className="mt-1 truncate text-[11.5px] font-medium text-stone-500">
          {seller.name} · {state.lang === 'te' ? village.nameTe : village.nameEn}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[11px] text-stone-500">
          <Stars value={seller.rating || 0} size={11} />
          {seller.rating > 0 && <span className="font-semibold text-amber-700">{seller.rating}</span>}
          {perKg ? (
            <span className="whitespace-nowrap text-stone-400">
              · ≈ {money(perKg)}/{L('kg', 'కి.లో')}
            </span>
          ) : null}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-leaf-50 px-2 py-0.5 text-[10px] font-bold text-leaf-800 ring-1 ring-inset ring-leaf-100">
            {free} {unitLabel(listing.unit, state.lang)} {L('free', 'అందుబాటులో')}
          </span>
          <span className="text-[10px] font-medium text-stone-400">
            {L('checked', 'చెక్ చేశారు')} {timeAgo(listing.stockConfirmedAt, state.lang)}
          </span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10.5px] text-stone-500">
          <Distance km={km} />
          {listing.delivery.enabled && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap font-bold text-leaf-700">
              <BadgeCheck size={12} /> {listing.delivery.fee === 0 ? L('Free delivery', 'ఉచిత డెలివరీ') : L('Delivers', 'డెలివరీ')}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}

