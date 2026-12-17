import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { VILLAGE_BY_ID, unitLabel, villageLabel } from '../../lib/data'
import { freeQty, useApp, useL } from '../../lib/store'
import { AppFrame } from '../../components/AppFrame'
import { BuyerLocation } from '../../components/BuyerLocation'
import { Btn, Field, Note, PriceRow, ScreenHeader, Sheet, StatusPill } from '../../components/ui'
import { countdown, money, shortDate } from '../../lib/format'
import { listingPriceBand } from '../../lib/listing'
import { playSuccess } from '../../lib/sound'

export default function SellerRequest() {
  const { id } = useParams()
  const { state, user, findCrop, acceptRequest, counterRequest, rejectRequest } = useApp()
  const L = useL()
  const nav = useNavigate()
  const location = useLocation()
  const [counterOpen, setCounterOpen] = useState(false)
  const [price, setPrice] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [justAccepted, setJustAccepted] = useState(
    Boolean((location.state as { justAccepted?: boolean } | null)?.justAccepted),
  )
  const [params] = useSearchParams()
  const quick = params.get('quick')

  const req = state.requests.find((r) => r.id === id)

  if (!req || !user)
    return (
      <AppFrame>
        <ScreenHeader title={L('Request', 'రిక్వెస్ట్')} back="/s" />
        <div className="p-6 text-sm text-stone-500">{L('Request not found.', 'రిక్వెస్ట్ దొరకలేదు.')}</div>
      </AppFrame>
    )

  const crop = findCrop(req.cropId)
  const buyer = state.users.find((u) => u.id === req.buyerId)
  const village = VILLAGE_BY_ID[req.villageId]
  const listing = state.listings.find((l) => l.id === req.listingId)
  const free = listing ? freeQty(listing) : 0
  const isOwner = req.sellerId === user.id
  const band = listingPriceBand(crop, listing?.unit ?? req.unit)

  function accept() {
    setError('')
    try {
      acceptRequest(req!.id)
      playSuccess()
      setJustAccepted(true)
    } catch {
      setError(L('Free stock is less than the requested quantity. Send a counter-offer with the quantity you can supply.', 'అందుబాటులో ఉన్న స్టాక్ కంటే ఎక్కువ అడిగారు. మీరు ఇవ్వగల పరిమాణంతో కౌంటర్ ఆఫర్ పంపండి.'))
    }
  }

  // A push button opens this page with ?quick=accept or ?quick=reject. Ask first, then act.
  function confirmQuick() {
    if (quick === 'accept') {
      try {
        acceptRequest(req!.id)
      } catch {
        setError(
          L(
            'Free stock is less than the requested quantity. Send a counter-offer with the quantity you can supply.',
            'అందుబాటులో ఉన్న స్టాక్ కంటే ఎక్కువ అడిగారు. మీరు ఇవ్వగల పరిమాణంతో కౌంటర్ ఆఫర్ పంపండి.',
          ),
        )
        return
      }
      setError('')
      playSuccess()
      setJustAccepted(true)
      nav(`/s/request/${req!.id}`, { replace: true })
    } else if (quick === 'reject') {
      rejectRequest(req!.id, L('No stock now', 'ఇప్పుడు స్టాక్ లేదు'))
      nav('/s', { replace: true })
    }
  }

  return (
    <AppFrame>
      {justAccepted && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-stone-900/75 p-4 backdrop-blur-sm">
          <div className="sheet-in w-full max-w-sm rounded-[28px] border border-white/70 bg-white p-6 text-center shadow-[0_30px_80px_-20px_rgba(10,25,15,0.55)]">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[26px] bg-gradient-to-br from-leaf-500 to-leaf-800 text-white shadow-btn ring-1 ring-inset ring-white/20">
              <CheckCircle2 size={40} strokeWidth={2.2} />
            </div>
            <h2 className="mt-4 text-[24px] font-extrabold tracking-[-0.03em] text-leaf-800">{L('Request accepted!', 'రిక్వెస్ట్ ఒప్పుకున్నారు!')}</h2>
            <p className="mt-1 text-sm text-stone-600">
              {L(
                `${buyer?.name ?? 'Buyer'} was told. Wait for the buyer to confirm the order.`,
                `${buyer?.name ?? 'కొనుగోలుదారు'} కి తెలిపాము. కొనుగోలుదారు ఆర్డర్ ఖరారు చేసే వరకు వేచి ఉండండి.`,
              )}
            </p>
            <button onClick={() => setJustAccepted(false)} className="btn-soft mt-5 w-full justify-center py-3 text-sm">
              {L('OK', 'సరే')}
            </button>
          </div>
        </div>
      )}
      <ScreenHeader title={L('Buyer request', 'కొనుగోలుదారు రిక్వెస్ట్')} subtitle={req.ref} back="/s" right={<StatusPill status={req.status} />} />
      <div className="flex-1 space-y-3 px-4 py-4">
        <div className="card p-4">
          <p className="text-xs font-medium text-stone-400">{L('From', 'నుంచి')}</p>
          <p className="text-base font-bold">{buyer?.name}</p>
          <p className="text-xs text-stone-500">
            {villageLabel(village, state.lang)} · {L('phone unlocks after confirm', 'ఖరారు తర్వాత ఫోన్ కనిపిస్తుంది')}
          </p>
          <div className="mt-2">
            <BuyerLocation
              fromVillageId={listing?.villageId ?? user.villageId}
              villageId={req.villageId}
              address={req.address}
            />
          </div>
          <div className="mt-2">
            <Note tone="sky">
              {L(
                'The buyer has not reserved anything yet. Accept only if the stock is really there.',
                'కొనుగోలుదారు ఇంకా ఏదీ రిజర్వ్ చేయలేదు. నిజంగా స్టాక్ ఉంటేనే ఒప్పుకోండి.',
              )}
            </Note>
          </div>
        </div>

        <div className="card p-4">
          <div className="divide-y divide-stone-100">
            <PriceRow label={L('Crop', 'పంట')} value={state.lang === 'te' ? crop?.nameTe ?? '' : crop?.nameEn ?? ''} />
            <PriceRow label={L('Quantity', 'పరిమాణం')} value={`${req.qty} ${unitLabel(req.unit, state.lang)}`} />
            <PriceRow label={L('Buyer offers', 'కొనుగోలుదారు ఆఫర్')} value={`${money(req.price)} / ${unitLabel(req.unit, state.lang)}`} />
            {listing && req.price < listing.price && (
              <PriceRow label={L('Your asking price', 'మీరు అడిగే ధర')} value={`${money(listing.price)} / ${unitLabel(req.unit, state.lang)}`} />
            )}
            <PriceRow label={L('How', 'రవాణా')} value={req.mode === 'PICKUP' ? L('Buyer collects', 'కొనుగోలుదారు తీసుకుంటారు') : L('You deliver', 'మీరు డెలివరీ')} />
            <PriceRow label={L('Delivery fee', 'డెలివరీ ఛార్జీ')} value={money(req.deliveryFee)} />
            <PriceRow label={L('Needed on', 'కావాల్సిన తేదీ')} value={shortDate(req.neededDate, state.lang)} />
            <PriceRow label={L('Total', 'మొత్తం')} value={money(req.price * req.qty + req.deliveryFee)} strong />
          </div>
          {req.note && <p className="mt-2 rounded-lg bg-stone-50 p-2 text-xs text-stone-600">{req.note}</p>}
        </div>

        <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-4 py-3 text-xs">
          <span className="text-stone-500">{L('Free stock in this listing', 'ఈ లిస్టింగ్‌లో ఉన్న స్టాక్')}</span>
          <span className="font-bold text-stone-800">{free} {unitLabel(req.unit, state.lang)}</span>
        </div>

        {req.status === 'REQUESTED' && isOwner && (
          <>
            {error && <Note tone="red">{error}</Note>}
            <Btn onClick={accept}>{L('Accept request', 'రిక్వెస్ట్ ఒప్పుకోండి')}</Btn>
            <Btn variant="soft" onClick={() => { setCounterOpen(true); setPrice(String(req.price)) }}>
              {L('Send a counter-offer', 'కౌంటర్ ఆఫర్ పంపండి')}
            </Btn>
            <Btn variant="ghost" onClick={() => { rejectRequest(req.id, L('No stock now', 'ఇప్పుడు స్టాక్ లేదు')); nav('/s') }}>
              {L('Cannot supply now', 'ఇప్పుడు ఇవ్వలేను')}
            </Btn>
            <p className="text-center text-[11px] text-stone-400">{L('Buyer must confirm the terms before stock is reserved.', 'స్టాక్ రిజర్వ్ కావాలంటే కొనుగోలుదారు నిబంధనలు ఖరారు చేయాలి.')}</p>
          </>
        )}

        {req.status === 'COUNTER_OFFERED' && (
          <Note tone="amber">{L('Waiting for the buyer to accept or decline your offer.', 'మీ ఆఫర్‌ను కొనుగోలుదారు ఒప్పుకోవాలి లేదా తిరస్కరించాలి.')}</Note>
        )}
        {req.status === 'SELLER_ACCEPTED' && (
          <Note tone="sky">{L('You accepted. Waiting for the buyer to confirm and reserve stock.', 'మీరు ఒప్పుకున్నారు. కొనుగోలుదారు ఖరారు చేసి స్టాక్ రిజర్వ్ చేయాలి.')}</Note>
        )}
        {req.status === 'CONFIRMED' && (
          <Btn onClick={() => nav('/s/orders')}>{L('Go to my orders', 'నా ఆర్డర్లకు వెళ్లండి')}</Btn>
        )}
        <p className="text-center text-[11px] text-stone-400">{L('Request expires in', 'గడువు')} {countdown(req.expiresAt, state.lang)}</p>
      </div>

      <Sheet open={counterOpen} onClose={() => setCounterOpen(false)} title={L('Counter-offer', 'కౌంటర్ ఆఫర్')}>
        <div className="space-y-3">
          <Field
            label={L('Your price per unit (Rs)', 'మీ ధర (రూ)')}
            hint={
              band
                ? L(`You can set ${money(band.min)} to ${money(band.max)} per ${unitLabel(req.unit, 'en')}.`, `${money(band.min)} నుంచి ${money(band.max)} వరకు పెట్టవచ్చు (ఒక ${unitLabel(req.unit, 'te')} కి).`)
                : undefined
            }
          >
            <input className="input" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
          </Field>
          <Field label={L('Message to buyer', 'కొనుగోలుదారుకు సందేశం')}>
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder={L('Example: fresh cut today morning', 'ఉదా: ఈరోజు ఉదయం కోసినది')} />
          </Field>
          {error && <Note tone="red">{error}</Note>}
          <Btn
            onClick={() => {
              const p = Number(price)
              if (!p || p <= 0) {
                setError(L('Enter a price above zero.', 'సున్నా కంటే ఎక్కువ ధర రాయండి.'))
                return
              }
              if (band && (p < band.min || p > band.max)) {
                setError(
                  L(
                    `Set a price between ${money(band.min)} and ${money(band.max)}.`,
                    `${money(band.min)} నుంచి ${money(band.max)} మధ్య ధర పెట్టండి.`,
                  ),
                )
                return
              }
              counterRequest(req.id, { price: p, qty: req.qty, deliveryFee: req.deliveryFee, mode: req.mode, note })
              setError('')
              setCounterOpen(false)
            }}
          >
            {L('Send offer', 'ఆఫర్ పంపండి')}
          </Btn>
          <p className="text-[11px] text-stone-400">{L('The buyer must accept before anything is reserved.', 'రిజర్వ్ కావాలంటే కొనుగోలుదారు ఒప్పుకోవాలి.')}</p>
        </div>
      </Sheet>

      <Sheet
        open={(quick === 'accept' || quick === 'reject') && isOwner && req.status === 'REQUESTED'}
        onClose={() => nav(`/s/request/${req.id}`, { replace: true })}
        title={quick === 'accept' ? L('Accept this request?', 'ఈ రిక్వెస్ట్ ఒప్పుకోండా?') : L('Reject this request?', 'ఈ రిక్వెస్ట్ తిరస్కరించాలా?')}
      >
        <div className="space-y-3">
          <BuyerLocation
            fromVillageId={listing?.villageId ?? user.villageId}
            villageId={req.villageId}
            address={req.address}
            compact
          />
          <p className="text-sm leading-relaxed text-stone-600">
            {L(
              `${buyer?.name ?? 'Buyer'} wants ${req.qty} ${unitLabel(req.unit, state.lang)} of ${state.lang === 'te' ? crop?.nameTe : crop?.nameEn} for ${money(req.price * req.qty + req.deliveryFee)}.`, 
              `${buyer?.name ?? 'కొనుగోలుదారు'} ${state.lang === 'te' ? crop?.nameTe : crop?.nameEn} ${req.qty} ${unitLabel(req.unit, state.lang)} కోసం ${money(req.price * req.qty + req.deliveryFee)} ఇస్తారు.`,
            )}
          </p>
          {error && <Note tone="red">{error}</Note>}
          <Btn onClick={confirmQuick}>
            {quick === 'accept' ? L('Yes, accept request', 'అవును, ఒప్పుకోండి') : L('Yes, reject request', 'అవును, తిరస్కరించండి')}
          </Btn>
          <Btn variant="ghost" onClick={() => nav(`/s/request/${req.id}`, { replace: true })}>
            {L('Cancel', 'వద్దు')}
          </Btn>
        </div>
      </Sheet>
    </AppFrame>
  )
}
