import { useState, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Bell, Home, Package, PlusCircle, ShieldCheck, ShoppingBasket, Store, UserRound } from 'lucide-react'
import { useApp, useL } from '../lib/store'
import { VILLAGE_BY_ID, unitLabel, villageLabel } from '../lib/data'
import { money } from '../lib/format'
import { cx } from './ui'
import { BuyerLocation } from './BuyerLocation'
import { playSuccess } from '../lib/sound'

export function AppFrame({ children }: { children: ReactNode }) {
  const { user, state, syncError, dismissIncoming, acceptRequest, rejectRequest, findCrop } = useApp()
  const L = useL()
  const { pathname } = useLocation()
  const nav = useNavigate()
  const [incomingError, setIncomingError] = useState('')
  const role = user?.activeRole ?? 'BUYER'
  const unread = state.notifications.filter((n) => n.userId === user?.id && !n.read).length

  const items =
    role === 'SELLER'
      ? [
          { to: '/s', label: L('Sell', 'అమ్మకం'), icon: Store },
          { to: '/s/add', label: L('Add crop', 'పంట చేర్చు'), icon: PlusCircle },
          { to: '/alerts', label: L('Alerts', 'అలర్ట్స్'), icon: Bell },
          { to: '/s/orders', label: L('Orders', 'ఆర్డర్లు'), icon: Package },
          { to: '/profile', label: L('Profile', 'ప్రొఫైల్'), icon: UserRound },
        ]
      : role === 'ADMIN'
        ? [
            { to: '/admin', label: L('Admin', 'అడ్మిన్'), icon: ShieldCheck },
            { to: '/alerts', label: L('Alerts', 'అలర్ట్స్'), icon: Bell },
            { to: '/profile', label: L('Profile', 'ప్రొఫైల్'), icon: UserRound },
          ]
        : [
            { to: '/b', label: L('Home', 'హోమ్'), icon: Home },
            { to: '/b/orders', label: L('Orders', 'ఆర్డర్లు'), icon: ShoppingBasket },
            { to: '/alerts', label: L('Alerts', 'అలర్ట్స్'), icon: Bell },
            { to: '/profile', label: L('Profile', 'ప్రొఫైల్'), icon: UserRound },
          ]

  const incoming = state.incomingAlert
  const incomingId = incoming ? incoming.link.split('/').pop() : ''
  const incomingRequest = incoming?.link.startsWith('/s/request/')
    ? state.requests.find((r) => r.id === incomingId)
    : undefined
  const incomingOrder = incoming?.link.startsWith('/s/order/')
    ? state.orders.find((o) => o.id === incomingId)
    : undefined
  const incomingCrop = incomingRequest ? findCrop(incomingRequest.cropId) : undefined
  const incomingBuyer = incomingRequest ? state.users.find((u) => u.id === incomingRequest.buyerId) : undefined
  const incomingVillage = incomingRequest ? VILLAGE_BY_ID[incomingRequest.villageId] : undefined
  const incomingListing = incomingRequest
    ? state.listings.find((l) => l.id === incomingRequest.listingId)
    : undefined
  const incomingFromVillage =
    incomingListing?.villageId ??
    state.users.find((u) => u.id === incomingRequest?.sellerId)?.villageId ??
    user?.villageId

  return (
    <div className="app-shell">
      {incoming && incoming.kind === 'ORDER' && (incomingRequest || incomingOrder) && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/70 p-4 backdrop-blur-sm">
          <div className="sheet-in max-h-[92vh] w-full max-w-sm overflow-y-auto rounded-[28px] border border-white/70 bg-white p-5 shadow-[0_30px_80px_-20px_rgba(10,25,15,0.55)]">
            {incomingRequest ? (
              <>
                <div className="inline-flex items-center gap-2 rounded-full border border-leaf-200/80 bg-leaf-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-leaf-800">
                  <span className="relative flex h-2 w-2">
                    <span className="soft-ping absolute inline-flex h-full w-full rounded-full bg-leaf-500" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-leaf-600" />
                  </span>
                  {L('New buyer request', 'కొత్త రిక్వెస్ట్')}
                </div>
                <p className="mt-2.5 text-2xl font-extrabold leading-tight tracking-[-0.03em]">
                  {state.lang === 'te' ? incomingCrop?.nameTe : incomingCrop?.nameEn}
                </p>
                <p className="mt-1 text-base font-bold text-stone-900">
                  {incomingRequest.qty} {unitLabel(incomingRequest.unit, state.lang)} ·{' '}
                  <span className="text-leaf-800">{money(incomingRequest.price * incomingRequest.qty + incomingRequest.deliveryFee)}</span>
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  {incomingBuyer?.name}
                  {incomingVillage ? ` · ${villageLabel(incomingVillage, state.lang)}` : ''}
                </p>
                <p className="mt-0.5 text-[11px] text-stone-400">{incomingRequest.ref}</p>
                <div className="mt-2">
                  <BuyerLocation
                    fromVillageId={incomingFromVillage}
                    villageId={incomingRequest.villageId}
                    address={incomingRequest.address}
                    compact
                  />
                </div>
                {incomingRequest.status === 'REQUESTED' ? (
                  <>
                    {incomingError && <p className="mt-2 rounded-lg bg-red-50 p-2 text-[11px] text-red-700">{incomingError}</p>}
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          try {
                            acceptRequest(incomingRequest.id)
                            playSuccess()
                            setIncomingError('')
                            dismissIncoming()
                            nav(`/s/request/${incomingRequest.id}`, { state: { justAccepted: true } })
                          } catch {
                            setIncomingError(
                              L(
                                'Free stock is less. Open the request and send a counter-offer.',
                                'స్టాక్ తక్కువగా ఉంది. రిక్వెస్ట్ తెరిచి కౌంటర్ ఆఫర్ పంపండి.',
                              ),
                            )
                          }
                        }}
                        className="btn-primary justify-center py-3 text-sm"
                      >
                        {L('Accept', 'ఒప్పుకోండి')}
                      </button>
                      <button
                        onClick={() => {
                          rejectRequest(incomingRequest.id, L('No stock now', 'ఇప్పుడు స్టాక్ లేదు'))
                          setIncomingError('')
                          dismissIncoming()
                        }}
                        className="btn-danger justify-center py-3 text-sm"
                      >
                        {L('Reject', 'తిరస్కరించండి')}
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="mt-3 rounded-lg bg-stone-50 p-2 text-xs text-stone-600">
                    {L('This request is already handled.', 'ఈ రిక్వెస్ట్ ఇప్పటికే పరిష్కారమైంది.')}
                  </p>
                )}
                <button
                  onClick={() => {
                    setIncomingError('')
                    dismissIncoming()
                    nav(`/s/request/${incomingRequest.id}`)
                  }}
                  className="btn-ghost mt-2 w-full justify-center py-2.5 text-xs"
                >
                  {L('Open full details', 'పూర్తి వివరాలు తెరవండి')}
                </button>
                <button
                  onClick={() => {
                    setIncomingError('')
                    dismissIncoming()
                  }}
                  className="mt-1 w-full py-2 text-center text-xs text-stone-400"
                >
                  {L('Later', 'తర్వాత')}
                </button>
              </>
            ) : (
              incomingOrder && (
                <>
                  <div className="inline-flex items-center gap-2 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-amber-800">
                    <span className="relative flex h-2 w-2">
                      <span className="soft-ping absolute inline-flex h-full w-full rounded-full bg-amber-500" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
                    </span>
                    {L('Order to confirm', 'ఖరారు చేయాల్సిన ఆర్డర్')}
                  </div>
                  <p className="mt-2 text-2xl font-extrabold">{incomingOrder.ref}</p>
                  <p className="mt-1 text-sm text-stone-600">
                    {incomingOrder.qty} {unitLabel(incomingOrder.unit, state.lang)} · {money(incomingOrder.total)}
                  </p>
                  <div className="mt-2">
                    <BuyerLocation
                      fromVillageId={
                        state.listings.find((l) => l.id === incomingOrder.listingId)?.villageId ??
                        user?.villageId
                      }
                      villageId={incomingOrder.villageId}
                      address={incomingOrder.address}
                      compact
                    />
                  </div>
                  <p className="mt-0.5 text-[11px] text-stone-400">
                    {L('Check the buyer location and stock, then confirm with the code.', 'కొనుగోలుదారు ఊరు, స్టాక్ చూసి కోడ్‌తో ఖరారు చేయండి.')}
                  </p>
                  <button
                    onClick={() => {
                      dismissIncoming()
                      nav(`/s/order/${incomingOrder.id}`)
                    }}
                    className="btn-soft mt-4 w-full justify-center py-3 text-sm"
                  >
                    {L('Open order', 'ఆర్డర్ తెరవండి')}
                  </button>
                  <button
                    onClick={() => dismissIncoming()}
                    className="mt-1 w-full py-2 text-center text-xs text-stone-400"
                  >
                    {L('Later', 'తర్వాత')}
                  </button>
                </>
              )
            )}
          </div>
        </div>
      )}
      {syncError && (
        <div className="mx-2 mt-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] leading-relaxed text-red-700">
          {syncError}
        </div>
      )}
      <main className="flex flex-1 flex-col pb-1">{children}</main>
      <nav className="sticky bottom-0 z-30 px-3 pb-[max(env(safe-area-inset-bottom),10px)] pt-1.5">
        <div className="nav-dock flex items-stretch justify-around px-1.5 py-1.5">
          {items.map(({ to, label, icon: Icon }) => {
            const active =
              pathname === to || (to !== '/b' && to !== '/s' && to !== '/admin' && pathname.startsWith(to + '/'))
            return (
              <NavLink
                key={to}
                to={to}
                className={cx(
                  'group flex flex-1 flex-col items-center gap-0.5 rounded-2xl px-1 py-1 text-[10px] font-bold transition',
                  active ? 'text-leaf-800' : 'text-stone-400 hover:text-stone-600',
                )}
              >
                <span
                  className={cx(
                    'relative grid h-9 w-12 place-items-center rounded-2xl transition duration-200',
                    active
                      ? 'bg-gradient-to-br from-leaf-600 to-leaf-800 text-white shadow-btn ring-1 ring-inset ring-white/15'
                      : 'group-hover:bg-stone-100',
                  )}
                >
                  <Icon size={19} strokeWidth={active ? 2.3 : 1.9} />
                  {to === '/alerts' && unread > 0 && (
                    <span className="absolute -right-0.5 -top-1 min-w-[16px] rounded-full bg-gradient-to-br from-red-500 to-rose-600 px-1 text-center text-[9px] font-extrabold leading-4 text-white ring-2 ring-white">
                      {unread > 9 ? '9+' : unread}
                    </span>
                  )}
                </span>
                <span className="truncate">{label}</span>
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
