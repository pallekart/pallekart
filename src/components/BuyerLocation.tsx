import { MapPin, Navigation } from 'lucide-react'
import { VILLAGE_BY_ID, villageLabel } from '../lib/data'
import { mapsLink } from '../lib/format'
import { distanceKm } from '../lib/listing'
import { useApp, useL } from '../lib/store'

type Props = {
  fromVillageId?: string
  villageId: string
  address?: string
  compact?: boolean
}

/** Buyer village, distance from the seller and a map link. Shown before the seller accepts. */
export function BuyerLocation({ fromVillageId, villageId, address, compact }: Props) {
  const { state } = useApp()
  const L = useL()
  const village = VILLAGE_BY_ID[villageId]
  const km = fromVillageId ? distanceKm(fromVillageId, villageId) : 0
  const distanceText =
    !fromVillageId || !village
      ? ''
      : km === 0
        ? L('same village · 0 km', 'మీ ఊరే · 0 కి.మీ')
        : L(`${km} km away`, `${km} కి.మీ దూరం`)

  if (compact) {
    return (
      <div className="rounded-xl border border-sky-100 bg-sky-50 px-3 py-2 text-xs text-stone-700">
        <p className="flex items-start gap-1.5">
          <MapPin size={14} className="mt-0.5 shrink-0 text-sky-700" />
          <span>
            {villageLabel(village, state.lang)}
            {distanceText && (
              <span className="ml-1 font-bold text-sky-800">· {distanceText}</span>
            )}
          </span>
        </p>
        {address && <p className="mt-1 pl-5 text-[11px] text-stone-500">{address}</p>}
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-sky-100 bg-sky-50 p-3 text-xs text-stone-700">
      <div className="flex items-start justify-between gap-2">
        <p className="flex items-start gap-1.5">
          <MapPin size={14} className="mt-0.5 shrink-0 text-sky-700" />
          <span>
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-sky-700">
              {L('Buyer location', 'కొనుగోలుదారు లొకేషన్')}
            </span>
            <span className="font-semibold text-stone-800">{villageLabel(village, state.lang)}</span>
          </span>
        </p>
        {distanceText && (
          <span className="shrink-0 rounded-full bg-sky-700 px-2 py-0.5 text-[10px] font-bold text-white">
            {distanceText}
          </span>
        )}
      </div>
      {address && (
        <p className="mt-1.5 text-[11px] text-stone-600">
          {L('Delivery point', 'డెలివరీ చోటు')}: {address}
        </p>
      )}
      {village && (
        <a
          href={mapsLink(village.lat, village.lng)}
          target="_blank"
          rel="noreferrer"
          className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-sky-800 underline"
        >
          <Navigation size={12} /> {L('View buyer village on map', 'మ్యాప్‌లో చూడండి')}
        </a>
      )}
    </div>
  )
}
