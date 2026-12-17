import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { supabase } from './supabase'
import { pushConfigured, refreshPushToken } from './push'
import { playChime, startRing, stopRing, unlockSound } from './sound'
import type {
  AppNotification,
  Category,
  Crop,
  Draft,
  Lang,
  Listing,
  Mode,
  Offer,
  Order,
  OrderEvent,
  OrderStatus,
  PurchaseRequest,
  Review,
  Role,
  Unit,
  User,
} from './types'

const LANG_KEY = 'vac_lang'

type State = {
  lang: Lang
  categories: Category[]
  crops: Crop[]
  users: User[]
  listings: Listing[]
  requests: PurchaseRequest[]
  orders: Order[]
  reviews: Review[]
  notifications: AppNotification[]
  incomingAlert: AppNotification | null
  currentUserId: string | null
  activeRole: Role
  draft: Draft
}

function emptyState(lang: Lang = 'en'): State {
  return {
    lang,
    categories: [],
    crops: [],
    users: [],
    listings: [],
    requests: [],
    orders: [],
    reviews: [],
    notifications: [],
    incomingAlert: null,
    currentUserId: null,
    activeRole: 'BUYER',
    draft: {},
  }
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`
}

const emailFor = (phone: string) => `${phone}@pallekart.local`
const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : new Date().toISOString())
const num = (v: unknown) => Number(v ?? 0)

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = any

function mapCategory(r: Row): Category {
  return {
    id: r.id,
    nameEn: r.name_en,
    nameTe: r.name_te,
    img: r.img ?? '',
    noteEn: r.note_en ?? '',
    noteTe: r.note_te ?? '',
  }
}

function mapCrop(r: Row): Crop {
  return {
    id: r.id,
    categoryId: r.category_id,
    nameEn: r.name_en,
    nameTe: r.name_te,
    aliases: r.aliases ?? [],
    units: r.units ?? [],
    priceHint: num(r.base_price),
    priceUnit: r.price_unit,
    priceMin: r.price_min == null ? undefined : num(r.price_min),
    priceMax: r.price_max == null ? undefined : num(r.price_max),
  }
}

function mapUser(r: Row, phone: string): User {
  return {
    id: r.id,
    name: r.name,
    phone,
    password: '',
    villageId: r.village_id ?? '',
    roles: r.roles ?? ['BUYER'],
    activeRole: r.active_role ?? 'BUYER',
    phoneVerified: Boolean(r.phone_verified),
    sellerStatus: r.seller_status ?? 'NONE',
    rating: num(r.rating),
    deals: num(r.deals),
    createdAt: iso(r.created_at),
  }
}

function mapListing(r: Row): Listing {
  return {
    id: r.id,
    sellerId: r.seller_id,
    cropId: r.crop_id,
    qty: num(r.qty),
    reservedQty: num(r.reserved_qty),
    unit: r.unit,
    unitSpecKg: r.unit_spec_kg == null ? undefined : num(r.unit_spec_kg),
    price: num(r.price),
    negotiable: Boolean(r.negotiable),
    photos: r.photos ?? [],
    villageId: r.village_id,
    landmark: r.landmark ?? '',
    harvestDate: r.harvest_date ?? '',
    stockConfirmedAt: iso(r.stock_confirmed_at),
    status: r.status ?? 'ACTIVE',
    delivery: {
      enabled: Boolean(r.delivery_enabled),
      maxKm: num(r.delivery_max_km),
      fee: num(r.delivery_fee),
      villages: r.delivery_villages ?? [],
    },
    loading: r.loading ?? 'INCLUDED',
    createdAt: iso(r.created_at),
  }
}

function mapRequest(r: Row): PurchaseRequest {
  return {
    id: r.id,
    ref: r.ref,
    buyerId: r.buyer_id,
    sellerId: r.seller_id,
    listingId: r.listing_id,
    cropId: r.crop_id,
    qty: num(r.qty),
    unit: r.unit,
    price: num(r.price),
    mode: r.mode,
    deliveryFee: num(r.delivery_fee),
    villageId: r.village_id,
    address: r.address ?? '',
    neededDate: r.needed_date ?? '',
    note: r.note ?? undefined,
    status: r.status,
    offer: r.offer ?? undefined,
    rejectReason: r.reject_reason ?? undefined,
    createdAt: iso(r.created_at),
    expiresAt: iso(r.expires_at),
  }
}

function mapOrder(r: Row, events: OrderEvent[], codes?: { confirm_code: string; delivery_code: string }): Order {
  return {
    id: r.id,
    ref: r.ref,
    requestId: r.request_id,
    buyerId: r.buyer_id,
    sellerId: r.seller_id,
    listingId: r.listing_id,
    cropId: r.crop_id,
    qty: num(r.qty),
    unit: r.unit,
    unitSpecKg: r.unit_spec_kg == null ? undefined : num(r.unit_spec_kg),
    price: num(r.price),
    mode: r.mode,
    deliveryFee: num(r.delivery_fee),
    total: num(r.total),
    villageId: r.village_id,
    address: r.address ?? '',
    confirmCode: codes?.confirm_code ?? '',
    deliveryCode: codes?.delivery_code ?? '',
    sellerConfirmedAt: r.seller_confirmed_at ? iso(r.seller_confirmed_at) : undefined,
    phoneUnlockedAt: r.phone_unlocked_at ? iso(r.phone_unlocked_at) : undefined,
    status: r.status as OrderStatus,
    events,
    actualQty: r.actual_qty == null ? undefined : num(r.actual_qty),
    paymentMode: r.payment_mode ?? undefined,
    paymentStatus: r.payment_status ?? 'PENDING',
    ticketId: r.ticket_id ?? undefined,
    ticketNote: r.ticket_note ?? undefined,
    createdAt: iso(r.created_at),
  }
}

function mapReview(r: Row): Review {
  return {
    id: r.id,
    orderId: r.order_id,
    stars: num(r.stars),
    comment: r.comment ?? '',
    at: iso(r.created_at),
  }
}

function mapNotification(r: Row): AppNotification {
  return {
    id: r.id,
    userId: r.user_id,
    titleEn: r.title_en,
    titleTe: r.title_te ?? '',
    bodyEn: r.body_en ?? '',
    bodyTe: r.body_te ?? '',
    link: r.link ?? '/',
    kind: (r.kind ?? 'GENERAL') as AppNotification['kind'],
    at: iso(r.created_at),
    read: Boolean(r.read_at),
    clicked: Boolean(r.clicked_at),
  }
}

function browserNotify(title: string, body: string, link: string) {
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      const n = new Notification(title, { body, icon: '/icon.svg', tag: link })
      n.onclick = () => {
        window.focus()
        window.location.assign(link)
      }
    }
  } catch {
    /* Some browsers block page notifications. In-app alerts still work. */
  }
}

type Loaded = Pick<
  State,
  'categories' | 'crops' | 'users' | 'listings' | 'requests' | 'orders' | 'reviews' | 'notifications'
> & { currentUserId: string; activeRole: Role }

async function loadAll(authUserId: string): Promise<Loaded> {
  const profile = await supabase
    .from('users')
    .select('id,active_role')
    .eq('auth_user_id', authUserId)
    .maybeSingle()
  if (profile.error) throw new Error(profile.error.message)
  if (!profile.data) throw new Error('Your profile was not found. Ask the admin to check your account.')

  const [cat, crop, usr, lst, req, ord, ev, rev, notif] = await Promise.all([
    supabase.from('categories').select('*').order('sort_order'),
    supabase.from('crops').select('*').order('created_at'),
    supabase.from('users').select(
      'id,name,village_id,roles,active_role,phone_verified,seller_status,rating,deals,created_at',
    ),
    supabase.from('listings').select('*').order('created_at', { ascending: false }),
    supabase.from('requests').select('*').order('created_at', { ascending: false }),
    supabase
      .from('orders')
      .select(
        'id,ref,request_id,buyer_id,seller_id,listing_id,crop_id,qty,unit,unit_spec_kg,price,mode,delivery_fee,total,village_id,address,seller_confirmed_at,phone_unlocked_at,status,actual_qty,payment_mode,payment_status,ticket_id,ticket_note,created_at,completed_at',
      )
      .order('created_at', { ascending: false }),
    supabase.from('order_events').select('*').order('created_at'),
    supabase.from('reviews').select('*').order('created_at', { ascending: false }),
    supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(200),
  ])

  for (const [name, res] of [
    ['categories', cat],
    ['crops', crop],
    ['users', usr],
    ['listings', lst],
    ['requests', req],
    ['orders', ord],
    ['order_events', ev],
    ['reviews', rev],
    ['notifications', notif],
  ] as const) {
    if (res.error) throw new Error(`${name}: ${res.error.message}`)
  }

  const contacts = await supabase.rpc('get_my_contacts')
  const phones = new Map<string, string>()
  for (const r of (contacts.data ?? []) as Row[]) phones.set(r.user_id, r.phone)

  const codes = await supabase.rpc('get_my_order_codes')
  const codeMap = new Map<string, { confirm_code: string; delivery_code: string }>()
  for (const r of (codes.data ?? []) as Row[]) {
    codeMap.set(r.order_id, { confirm_code: r.confirm_code, delivery_code: r.delivery_code })
  }

  const eventsByOrder = new Map<string, OrderEvent[]>()
  for (const r of (ev.data ?? []) as Row[]) {
    const list = eventsByOrder.get(r.order_id) ?? []
    list.push({ status: r.status as OrderStatus, at: iso(r.created_at), by: r.by_role })
    eventsByOrder.set(r.order_id, list)
  }

  const users = ((usr.data ?? []) as Row[]).map((r) => mapUser(r, phones.get(r.id) ?? ''))

  return {
    categories: ((cat.data ?? []) as Row[]).map(mapCategory),
    crops: ((crop.data ?? []) as Row[]).map(mapCrop),
    users,
    listings: ((lst.data ?? []) as Row[]).map(mapListing),
    requests: ((req.data ?? []) as Row[]).map(mapRequest),
    orders: ((ord.data ?? []) as Row[]).map((r) => mapOrder(r, eventsByOrder.get(r.id) ?? [], codeMap.get(r.id))),
    reviews: ((rev.data ?? []) as Row[]).map(mapReview),
    notifications: ((notif.data ?? []) as Row[]).map(mapNotification),
    currentUserId: profile.data.id,
    activeRole: (profile.data.active_role ?? 'BUYER') as Role,
  }
}

export function slugId(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'item'
}

export function freeQty(l: Listing) {
  return Math.max(0, l.qty - l.reservedQty)
}

type RegisterInput = {
  name: string
  phone: string
  password: string
  villageId: string
  wantsBuy: boolean
  wantsSell: boolean
}

type NewListing = {
  cropId: string
  qty: number
  unit: Unit
  unitSpecKg?: number
  price: number
  negotiable: boolean
  villageId: string
  landmark: string
  harvestDate: string
  deliveryEnabled: boolean
  deliveryFee: number
  deliveryMaxKm: number
  loading: 'INCLUDED' | 'PAID'
  photo: string
}

type NewCategory = {
  nameEn: string
  nameTe: string
  noteEn: string
  noteTe: string
  img: string
}

type NewCrop = {
  categoryId: string
  nameEn: string
  nameTe: string
  aliases: string[]
  units: Unit[]
  priceHint: number
  priceUnit: Unit
  priceMin?: number
  priceMax?: number
}

type PlaceRequestInput = {
  listingId: string
  qty: number
  unit: Unit
  mode: Mode
  deliveryFee: number
  villageId: string
  address: string
  neededDate: string
  note?: string
  askPrice?: number
}

type Api = {
  state: State
  user: User | null
  ready: boolean
  syncError: string
  findCrop: (id: string | undefined) => Crop | undefined
  findCategory: (id: string | undefined) => Category | undefined
  addCategory: (input: NewCategory) => void
  updateCategory: (id: string, patch: Partial<NewCategory>) => void
  deleteCategory: (id: string) => void
  addCrop: (input: NewCrop) => void
  updateCrop: (id: string, patch: Partial<NewCrop>) => void
  deleteCrop: (id: string) => void
  register: (input: RegisterInput) => Promise<void>
  login: (phone: string, password: string) => Promise<User>
  logout: () => void
  setLang: (lang: Lang) => void
  switchRole: (role: Role) => void
  applySeller: () => void
  setDraft: (patch: Partial<Draft>) => void
  placeRequest: (input: PlaceRequestInput) => PurchaseRequest
  cancelRequest: (id: string) => void
  acceptRequest: (id: string) => void
  counterRequest: (id: string, offer: Offer) => void
  acceptCounter: (id: string) => void
  rejectRequest: (id: string, reason: string) => void
  confirmRequest: (id: string) => Promise<string>
  unlockOrderContact: (orderId: string) => Promise<void>
  confirmOrderBySeller: (orderId: string, code: string) => Promise<boolean>
  verifyDelivery: (orderId: string, code: string) => Promise<boolean>
  completeOrder: (orderId: string, actualQty: number, paymentMode: 'CASH' | 'UPI') => Promise<void>
  disputeOrder: (orderId: string, category: string, note: string) => Promise<void>
  addReview: (orderId: string, stars: number, comment: string) => Promise<void>
  reconfirmListing: (id: string) => void
  addListing: (input: NewListing) => string
  toggleListing: (id: string) => void
  markNotificationsRead: () => void
  markNotificationRead: (id: string) => void
  dismissIncoming: () => void
  savePushToken: (token: string) => void
  verifyPhone: (userId: string) => void
  verifySeller: (userId: string) => void
  rejectSeller: (userId: string) => void
}

const AppCtx = createContext<Api | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => emptyState())
  const [ready, setReady] = useState(false)
  const [syncError, setSyncError] = useState('')
  const alertTab = useRef<BroadcastChannel | null>(null)
  const alertRef = useRef<AppNotification | null>(null)
  alertRef.current = state.incomingAlert

  // One seller can have two tabs open (for example a push link opens a new tab).
  // Stop the ring and close the alert in all tabs when one tab handles it.
  function stopEverywhere(requestId?: string) {
    stopRing()
    try {
      alertTab.current?.postMessage({ type: 'stop', requestId })
    } catch {
      // Broadcast is optional. The current tab still stops.
    }
  }

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const ch = new BroadcastChannel('vac-alerts')
    alertTab.current = ch
    ch.onmessage = (e: MessageEvent) => {
      const data = e.data as { type?: string; requestId?: string } | null
      if (!data || data.type !== 'stop') return
      stopRing()
      setState((s) => {
        if (!s.incomingAlert) return s
        const id = s.incomingAlert.link.split('/').pop()
        if (data.requestId && id !== data.requestId) return s
        return { ...s, incomingAlert: null }
      })
    }
    return () => {
      ch.close()
      alertTab.current = null
    }
  }, [])

  // If the open alert's request is already handled (in another tab or offline),
  // close the alert and stop the ring.
  useEffect(() => {
    const inc = state.incomingAlert
    if (!inc || !inc.link.startsWith('/s/request/')) return
    const id = inc.link.split('/').pop()
    const req = state.requests.find((r) => r.id === id)
    if (req && req.status !== 'REQUESTED') {
      stopRing()
      setState((s) => (s.incomingAlert?.id === inc.id ? { ...s, incomingAlert: null } : s))
    }
  }, [state.incomingAlert, state.requests])

  async function refresh() {
    try {
      const { data } = await supabase.auth.getSession()
      if (!data.session?.user) return
      const next = await loadAll(data.session.user.id)
      setState((s) => ({
        ...s,
        ...next,
        lang: s.lang,
        draft: s.draft,
      }))
      setSyncError('')
    } catch (err) {
      setSyncError((err as Error).message)
    }
  }

  /** Run a Supabase write, then reload the data. Failures show a banner and reload. */
  function sync(p: PromiseLike<{ error: { message: string } | null }>) {
    Promise.resolve(p)
      .then((res) => {
        if (res?.error) {
          setSyncError(res.error.message)
          void refresh()
        } else {
          setSyncError('')
          void refresh()
        }
      })
      .catch((err: Error) => {
        setSyncError(err.message)
        void refresh()
      })
  }

  // Browsers allow sound only after the first tap or key press.
  useEffect(() => {
    const unlock = () => unlockSound()
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    window.addEventListener('touchstart', unlock, { passive: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      window.removeEventListener('touchstart', unlock)
      stopRing()
    }
  }, [])

  useEffect(() => {
    const saved = localStorage.getItem(LANG_KEY) === 'te' ? 'te' : 'en'
    setState((s) => ({ ...s, lang: saved }))
    void (async () => {
      try {
        const { data } = await supabase.auth.getSession()
        if (data.session?.user) {
          const next = await loadAll(data.session.user.id)
          setState((s) => ({ ...s, ...next, lang: saved }))
        }
      } catch (err) {
        setSyncError((err as Error).message)
      } finally {
        setReady(true)
      }
    })()
  }, [])

  // Live alerts: new rows appear without a page refresh.
  useEffect(() => {
    const userId = state.currentUserId
    if (!userId) return
    const channel = supabase
      .channel(`alerts-${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        (payload) => {
          const n = mapNotification(payload.new as Row)
          const isSellerAction =
            n.kind === 'ORDER' && (n.link.startsWith('/s/request/') || n.link.startsWith('/s/order/'))
          setState((s) => {
            if (s.notifications.some((x) => x.id === n.id)) return s
            return {
              ...s,
              notifications: [n, ...s.notifications],
              incomingAlert: isSellerAction && !n.read ? n : s.incomingAlert,
            }
          })
          if (!pushConfigured) browserNotify(n.titleEn, n.bodyEn, n.link)
          // Sound only in a visible tab. A hidden tab gets the system push.
          const visible = document.visibilityState === 'visible'
          if (isSellerAction && !n.read) {
            if (visible) startRing()
          } else if (visible) playChime()
          // The alert row can arrive before its request/order row is in local state.
          // Reload so the full-screen card has the details to show.
          if (isSellerAction) {
            void refresh()
            window.setTimeout(() => void refresh(), 1200)
          }
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        (payload) => {
          const n = mapNotification(payload.new as Row)
          setState((s) => ({
            ...s,
            notifications: s.notifications.map((x) => (x.id === n.id ? n : x)),
          }))
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'requests' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const r = mapRequest(payload.new as Row)
            setState((s) =>
              s.requests.some((x) => x.id === r.id) ? s : { ...s, requests: [r, ...s.requests] },
            )
            return
          }
          if (payload.eventType === 'UPDATE') {
            const r = mapRequest(payload.new as Row)
            setState((s) => ({
              ...s,
              requests: s.requests.map((x) => (x.id === r.id ? r : x)),
            }))
            const cur = alertRef.current
            if (
              cur &&
              cur.link.startsWith('/s/request/') &&
              cur.link.split('/').pop() === r.id &&
              r.status !== 'REQUESTED'
            ) {
              stopEverywhere(r.id)
            }
          }
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          void refresh()
        },
      )
      .subscribe()
    return () => {
      void supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.currentUserId])

  // Stop the ringtone when the seller switches tab or closes the page.
  useEffect(() => {
    const stopWhenHidden = () => {
      if (document.hidden) stopRing()
    }
    document.addEventListener('visibilitychange', stopWhenHidden)
    window.addEventListener('pagehide', stopRing)
    return () => {
      document.removeEventListener('visibilitychange', stopWhenHidden)
      window.removeEventListener('pagehide', stopRing)
    }
  }, [])

  // Reload when the tab becomes active again, to catch anything missed offline.
  useEffect(() => {
    if (!state.currentUserId) return
    const onWake = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    window.addEventListener('focus', onWake)
    document.addEventListener('visibilitychange', onWake)
    return () => {
      window.removeEventListener('focus', onWake)
      document.removeEventListener('visibilitychange', onWake)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.currentUserId])

  // Keep the device push token fresh when the user opens the app.
  useEffect(() => {
    const userId = state.currentUserId
    if (!userId || !pushConfigured) return
    let cancelled = false
    void refreshPushToken().then((token) => {
      if (!token || cancelled) return
      void supabase
        .from('push_tokens')
        .upsert(
          { token, user_id: userId, platform: 'web', last_seen_at: new Date().toISOString() },
          { onConflict: 'token' },
        )
        .then(({ error }) => {
          if (error) setSyncError(error.message)
        })
    })
    return () => {
      cancelled = true
    }
  }, [state.currentUserId])

  const user = state.users.find((u) => u.id === state.currentUserId) ?? null

  const api: Api = {
    state,
    user,
    ready,
    syncError,

    findCrop(id) {
      return state.crops.find((c) => c.id === id)
    },

    findCategory(id) {
      return state.categories.find((c) => c.id === id)
    },

    addCategory(input) {
      const base = slugId(input.nameEn)
      const id = state.categories.some((c) => c.id === base) ? uid(base) : base
      const cat: Category = { ...input, id }
      setState((s) => ({ ...s, categories: [...s.categories, cat] }))
      sync(
        supabase.from('categories').insert({
          id,
          name_en: input.nameEn,
          name_te: input.nameTe,
          note_en: input.noteEn,
          note_te: input.noteTe,
          img: input.img,
          sort_order: state.categories.length + 1,
        }),
      )
    },

    updateCategory(id, patch) {
      setState((s) => ({
        ...s,
        categories: s.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }))
      const row: Row = {}
      if (patch.nameEn !== undefined) row.name_en = patch.nameEn
      if (patch.nameTe !== undefined) row.name_te = patch.nameTe
      if (patch.noteEn !== undefined) row.note_en = patch.noteEn
      if (patch.noteTe !== undefined) row.note_te = patch.noteTe
      if (patch.img !== undefined) row.img = patch.img
      if (Object.keys(row).length > 0) sync(supabase.from('categories').update(row).eq('id', id))
    },

    deleteCategory(id) {
      if (state.categories.length <= 1) throw new Error('Keep at least one category.')
      if (state.crops.some((c) => c.categoryId === id))
        throw new Error('Remove the crops in this category first.')
      setState((s) => ({ ...s, categories: s.categories.filter((c) => c.id !== id) }))
      sync(supabase.from('categories').delete().eq('id', id))
    },

    addCrop(input) {
      const base = slugId(input.nameEn)
      const id = state.crops.some((c) => c.id === base) ? uid(base) : base
      const crop: Crop = { ...input, id }
      setState((s) => ({ ...s, crops: [...s.crops, crop] }))
      sync(
        supabase.from('crops').insert({
          id,
          category_id: input.categoryId,
          name_en: input.nameEn,
          name_te: input.nameTe,
          aliases: input.aliases,
          units: input.units,
          base_price: input.priceHint,
          price_unit: input.priceUnit,
          price_min: input.priceMin ?? null,
          price_max: input.priceMax ?? null,
        }),
      )
    },

    updateCrop(id, patch) {
      setState((s) => ({
        ...s,
        crops: s.crops.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }))
      const row: Row = {}
      if (patch.categoryId !== undefined) row.category_id = patch.categoryId
      if (patch.nameEn !== undefined) row.name_en = patch.nameEn
      if (patch.nameTe !== undefined) row.name_te = patch.nameTe
      if (patch.aliases !== undefined) row.aliases = patch.aliases
      if (patch.units !== undefined) row.units = patch.units
      if (patch.priceHint !== undefined) row.base_price = patch.priceHint
      if (patch.priceUnit !== undefined) row.price_unit = patch.priceUnit
      if (patch.priceMin !== undefined) row.price_min = patch.priceMin ?? null
      if (patch.priceMax !== undefined) row.price_max = patch.priceMax ?? null
      if (Object.keys(row).length > 0) sync(supabase.from('crops').update(row).eq('id', id))
    },

    deleteCrop(id) {
      if (
        state.listings.some((l) => l.cropId === id) ||
        state.requests.some((r) => r.cropId === id) ||
        state.orders.some((o) => o.cropId === id)
      )
        throw new Error('A listing or order uses this crop.')
      setState((s) => ({ ...s, crops: s.crops.filter((c) => c.id !== id) }))
      sync(supabase.from('crops').delete().eq('id', id))
    },

    async register(input) {
      const phone = input.phone.replace(/\D/g, '')
      if (!/^\d{10}$/.test(phone)) throw new Error('Enter a 10-digit phone number.')
      if (input.password.length < 8) throw new Error('Password must be at least 8 characters.')
      if (!input.wantsBuy && !input.wantsSell) throw new Error('Choose Buy, Sell or Both.')
      if (state.users.some((u) => u.phone === phone))
        throw new Error('This phone number already has an account. Please log in.')

      const roles: Role[] = []
      if (input.wantsBuy) roles.push('BUYER')
      if (input.wantsSell) roles.push('SELLER')

      const { data, error } = await supabase.auth.signUp({
        email: emailFor(phone),
        password: input.password,
      })
      if (error) {
        if (error.message.toLowerCase().includes('already')) {
          throw new Error('This phone number already has an account. Please log in.')
        }
        throw new Error(error.message)
      }
      if (!data.session || !data.user) {
        throw new Error('Email confirmation is ON in Supabase. Turn it OFF in Authentication settings.')
      }

      const newUser: User = {
        id: uid('u'),
        name: input.name.trim(),
        phone,
        password: '',
        villageId: input.villageId,
        roles,
        activeRole: input.wantsBuy ? 'BUYER' : 'SELLER',
        phoneVerified: false,
        sellerStatus: input.wantsSell ? 'PENDING' : 'NONE',
        rating: 0,
        deals: 0,
        createdAt: new Date().toISOString(),
      }

      const ins = await supabase.from('users').insert({
        id: newUser.id,
        name: newUser.name,
        phone: newUser.phone,
        village_id: newUser.villageId,
        roles: newUser.roles,
        active_role: newUser.activeRole,
        auth_user_id: data.user.id,
      })
      if (ins.error) {
        await supabase.auth.signOut()
        throw new Error(ins.error.message)
      }

      const next = await loadAll(data.user.id)
      setState((s) => ({ ...s, ...next, draft: {}, incomingAlert: null }))
    },

    async login(phone, password) {
      const p = phone.replace(/\D/g, '')
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailFor(p),
        password,
      })
      if (error || !data.user) throw new Error('Phone number or password is wrong.')
      try {
        const next = await loadAll(data.user.id)
        setState((s) => ({ ...s, ...next, draft: {}, incomingAlert: null }))
        return next.users.find((u) => u.id === next.currentUserId)!
      } catch (err) {
        await supabase.auth.signOut()
        throw err
      }
    },

    logout() {
      void supabase.auth.signOut()
      setState((s) => ({ ...emptyState(s.lang), lang: s.lang }))
    },

    setLang(lang) {
      localStorage.setItem(LANG_KEY, lang)
      setState((s) => ({ ...s, lang }))
    },

    switchRole(role) {
      if (!user || !user.roles.includes(role)) return
      setState((s) => ({
        ...s,
        activeRole: role,
        users: s.users.map((u) => (u.id === user.id ? { ...u, activeRole: role } : u)),
      }))
      sync(supabase.rpc('set_active_role', { p_role: role }))
    },

    applySeller() {
      if (!user) return
      setState((s) => ({
        ...s,
        users: s.users.map((u) =>
          u.id === user.id
            ? {
                ...u,
                roles: u.roles.includes('SELLER') ? u.roles : [...u.roles, 'SELLER'],
                sellerStatus: u.sellerStatus === 'NONE' ? 'PENDING' : u.sellerStatus,
              }
            : u,
        ),
      }))
      sync(supabase.rpc('apply_seller'))
    },

    setDraft(patch) {
      setState((s) => ({ ...s, draft: { ...s.draft, ...patch } }))
    },

    placeRequest(input) {
      if (!user) throw new Error('Please log in first.')
      const listing = state.listings.find((l) => l.id === input.listingId)
      if (!listing) throw new Error('Listing not found.')
      if (listing.status !== 'ACTIVE') throw new Error('This listing is not available now.')
      if (!(input.qty > 0)) throw new Error('Enter a quantity above zero.')
      if (input.qty > freeQty(listing)) throw new Error('That quantity is no longer free.')
      if (listing.sellerId === user.id) throw new Error('This is your own listing.')
      let ask = listing.price
      if (input.askPrice != null && listing.negotiable) {
        if (input.askPrice <= 0) throw new Error('Enter a price above zero.')
        if (input.askPrice > listing.price)
          throw new Error('Your offer cannot be above the asking price.')
        if (input.askPrice < listing.price * 0.6)
          throw new Error('Your offer is too low. The lowest offer is 60% of the asking price.')
        ask = Math.round(input.askPrice)
      }
      const req: PurchaseRequest = {
        id: uid('r'),
        ref: `VAC-26-${String(Date.now() % 1000000).padStart(6, '0')}`,
        buyerId: user.id,
        sellerId: listing.sellerId,
        listingId: listing.id,
        cropId: listing.cropId,
        qty: input.qty,
        unit: input.unit,
        price: ask,
        mode: input.mode,
        deliveryFee: input.deliveryFee,
        villageId: input.villageId,
        address: input.address,
        neededDate: input.neededDate,
        note: input.note,
        status: 'REQUESTED',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 4 * 3600 * 1000).toISOString(),
      }
      setState((s) => ({ ...s, requests: [req, ...s.requests] }))

      sync(
        supabase.from('requests').insert({
          id: req.id,
          ref: req.ref,
          buyer_id: req.buyerId,
          seller_id: req.sellerId,
          listing_id: req.listingId,
          crop_id: req.cropId,
          qty: req.qty,
          unit: req.unit,
          price: req.price,
          asking_price: listing.price,
          mode: req.mode,
          delivery_fee: req.deliveryFee,
          village_id: req.villageId,
          address: req.address,
          needed_date: req.neededDate || null,
          note: req.note ?? null,
          status: 'REQUESTED',
          expires_at: req.expiresAt,
        }),
      )

      const te = state.lang === 'te'
      browserNotify(
        te ? 'కొత్త రిక్వెస్ట్' : 'Request sent',
        te ? `రిక్వెస్ట్ ${req.ref} పంపబడింది.` : `Request ${req.ref} sent to the seller.`,
        `/b/request/${req.id}`,
      )
      return req
    },

    cancelRequest(id) {
      stopEverywhere(id)
      setState((s) => ({
        ...s,
        requests: s.requests.map((r) =>
          r.id === id && ['REQUESTED', 'COUNTER_OFFERED', 'SELLER_ACCEPTED'].includes(r.status)
            ? { ...r, status: 'CANCELLED' }
            : r,
        ),
      }))
      sync(supabase.from('requests').update({ status: 'CANCELLED' }).eq('id', id))
    },

    acceptRequest(id) {
      stopEverywhere(id)
      const req = state.requests.find((r) => r.id === id)
      const listing = req && state.listings.find((l) => l.id === req.listingId)
      if (!req || !listing) throw new Error('Request not found.')
      if (req.qty > freeQty(listing)) throw new Error('Not enough free stock. Send a counter-offer.')
      setState((s) => ({
        ...s,
        requests: s.requests.map((r) =>
          r.id === id && r.status === 'REQUESTED' ? { ...r, status: 'SELLER_ACCEPTED' } : r,
        ),
      }))
      sync(
        supabase
          .from('requests')
          .update({ status: 'SELLER_ACCEPTED' })
          .eq('id', id)
          .eq('status', 'REQUESTED'),
      )
    },

    counterRequest(id, offer) {
      stopEverywhere(id)
      setState((s) => ({
        ...s,
        requests: s.requests.map((r) =>
          r.id === id && r.status === 'REQUESTED'
            ? { ...r, status: 'COUNTER_OFFERED', offer }
            : r,
        ),
      }))
      sync(
        supabase
          .from('requests')
          .update({ status: 'COUNTER_OFFERED', offer })
          .eq('id', id)
          .eq('status', 'REQUESTED'),
      )
    },

    acceptCounter(id) {
      stopEverywhere(id)
      const req = state.requests.find((r) => r.id === id)
      if (!req || req.status !== 'COUNTER_OFFERED' || !req.offer) return
      setState((s) => ({
        ...s,
        requests: s.requests.map((r) => {
          if (r.id !== id || r.status !== 'COUNTER_OFFERED' || !r.offer) return r
          return {
            ...r,
            status: 'SELLER_ACCEPTED',
            price: r.offer.price,
            qty: r.offer.qty,
            deliveryFee: r.offer.deliveryFee,
            mode: r.offer.mode,
          }
        }),
      }))
      sync(
        supabase
          .from('requests')
          .update({
            status: 'SELLER_ACCEPTED',
            price: req.offer.price,
            qty: req.offer.qty,
            delivery_fee: req.offer.deliveryFee,
            mode: req.offer.mode,
          })
          .eq('id', id)
          .eq('status', 'COUNTER_OFFERED'),
      )
    },

    rejectRequest(id, reason) {
      stopEverywhere(id)
      setState((s) => ({
        ...s,
        requests: s.requests.map((r) =>
          r.id === id && r.status === 'REQUESTED'
            ? { ...r, status: 'REJECTED', rejectReason: reason }
            : r,
        ),
      }))
      sync(
        supabase
          .from('requests')
          .update({ status: 'REJECTED', reject_reason: reason })
          .eq('id', id)
          .eq('status', 'REQUESTED'),
      )
    },

    async confirmRequest(id) {
      const req = state.requests.find((r) => r.id === id)
      if (!req) throw new Error('Request not found.')
      if (req.status !== 'SELLER_ACCEPTED') throw new Error('Seller has not accepted yet.')
      if (new Date(req.expiresAt).getTime() < Date.now())
        throw new Error('This request expired. Please send a new request.')
      const { data, error } = await supabase.rpc('confirm_request', { p_request_id: id })
      if (error) throw new Error(error.message)
      await refresh()
      return data as string
    },

    async unlockOrderContact(orderId) {
      const { error } = await supabase.rpc('unlock_order_contact', { p_order_id: orderId })
      if (error) {
        setSyncError(error.message)
        void refresh()
        return
      }
      await refresh()
    },

    async confirmOrderBySeller(orderId, code) {
      const { error } = await supabase.rpc('confirm_order', {
        p_order_id: orderId,
        p_code: code.trim(),
      })
      if (error) {
        if (error.message.includes('code')) return false
        setSyncError(error.message)
        void refresh()
        return false
      }
      await refresh()
      return true
    },

    async verifyDelivery(orderId, code) {
      const { error } = await supabase.rpc('verify_delivery', {
        p_order_id: orderId,
        p_code: code.trim(),
      })
      if (error) {
        if (error.message.includes('code')) return false
        setSyncError(error.message)
        void refresh()
        return false
      }
      await refresh()
      return true
    },

    async completeOrder(orderId, actualQty, paymentMode) {
      const { error } = await supabase.rpc('complete_order', {
        p_order_id: orderId,
        p_actual_qty: actualQty,
        p_payment_mode: paymentMode,
      })
      if (error) {
        setSyncError(error.message)
        void refresh()
        return
      }
      await refresh()
    },

    async disputeOrder(orderId, category, note) {
      const { error } = await supabase.rpc('dispute_order', {
        p_order_id: orderId,
        p_category: category,
        p_note: note,
      })
      if (error) {
        setSyncError(error.message)
        void refresh()
        return
      }
      await refresh()
    },

    async addReview(orderId, stars, comment) {
      const { error } = await supabase.rpc('submit_review', {
        p_order_id: orderId,
        p_stars: stars,
        p_comment: comment,
      })
      if (error) {
        setSyncError(error.message)
        void refresh()
        return
      }
      await refresh()
    },

    reconfirmListing(id) {
      const at = new Date().toISOString()
      setState((s) => ({
        ...s,
        listings: s.listings.map((l) => (l.id === id ? { ...l, stockConfirmedAt: at } : l)),
      }))
      sync(supabase.from('listings').update({ stock_confirmed_at: at }).eq('id', id))
    },

    addListing(input) {
      if (!user) throw new Error('Please log in first.')
      if (user.sellerStatus !== 'VERIFIED')
        throw new Error('Admin must verify your phone and seller profile first.')
      const listing: Listing = {
        id: uid('l'),
        sellerId: user.id,
        cropId: input.cropId,
        qty: input.qty,
        reservedQty: 0,
        unit: input.unit,
        unitSpecKg: input.unitSpecKg,
        price: input.price,
        negotiable: input.negotiable,
        photos: [input.photo],
        villageId: input.villageId,
        landmark: input.landmark,
        harvestDate: input.harvestDate,
        stockConfirmedAt: new Date().toISOString(),
        status: 'ACTIVE',
        delivery: {
          enabled: input.deliveryEnabled,
          maxKm: input.deliveryMaxKm,
          fee: input.deliveryFee,
          villages: [],
        },
        loading: input.loading,
        createdAt: new Date().toISOString(),
      }
      setState((s) => ({ ...s, listings: [listing, ...s.listings] }))
      sync(
        supabase.from('listings').insert({
          id: listing.id,
          seller_id: listing.sellerId,
          crop_id: listing.cropId,
          qty: listing.qty,
          unit: listing.unit,
          unit_spec_kg: listing.unitSpecKg ?? null,
          price: listing.price,
          negotiable: listing.negotiable,
          photos: listing.photos,
          village_id: listing.villageId,
          landmark: listing.landmark,
          harvest_date: listing.harvestDate || null,
          delivery_enabled: listing.delivery.enabled,
          delivery_max_km: listing.delivery.maxKm,
          delivery_fee: listing.delivery.fee,
          delivery_villages: [],
          loading: listing.loading,
        }),
      )
      return listing.id
    },

    toggleListing(id) {
      const listing = state.listings.find((l) => l.id === id)
      if (!listing) return
      const status = listing.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE'
      setState((s) => ({
        ...s,
        listings: s.listings.map((l) => (l.id === id ? { ...l, status } : l)),
      }))
      sync(supabase.from('listings').update({ status }).eq('id', id))
    },

    verifyPhone(userId) {
      const u = state.users.find((x) => x.id === userId)
      if (!u) return
      setState((s) => ({
        ...s,
        users: s.users.map((x) => (x.id === userId ? { ...x, phoneVerified: true } : x)),
      }))
      sync(
        supabase.rpc('admin_set_user', {
          p_user_id: userId,
          p_phone_verified: true,
          p_seller_status: u.sellerStatus,
        }),
      )
    },

    verifySeller(userId) {
      const u = state.users.find((x) => x.id === userId)
      if (!u) return
      setState((s) => ({
        ...s,
        users: s.users.map((x) =>
          x.id === userId ? { ...x, sellerStatus: 'VERIFIED', phoneVerified: true } : x,
        ),
      }))
      sync(
        supabase.rpc('admin_set_user', {
          p_user_id: userId,
          p_phone_verified: true,
          p_seller_status: 'VERIFIED',
        }),
      )
    },

    rejectSeller(userId) {
      const u = state.users.find((x) => x.id === userId)
      if (!u) return
      setState((s) => ({
        ...s,
        users: s.users.map((x) => (x.id === userId ? { ...x, sellerStatus: 'REJECTED' } : x)),
      }))
      sync(
        supabase.rpc('admin_set_user', {
          p_user_id: userId,
          p_phone_verified: u.phoneVerified,
          p_seller_status: 'REJECTED',
        }),
      )
    },

    markNotificationsRead() {
      if (!user) return
      const now = new Date().toISOString()
      setState((s) => ({
        ...s,
        notifications: s.notifications.map((n) =>
          n.userId === user.id && !n.read ? { ...n, read: true } : n,
        ),
      }))
      sync(
        supabase
          .from('notifications')
          .update({ read_at: now })
          .eq('user_id', user.id)
          .is('read_at', null),
      )
    },

    markNotificationRead(id) {
      if (!user) return
      const now = new Date().toISOString()
      setState((s) => ({
        ...s,
        notifications: s.notifications.map((n) =>
          n.id === id && n.userId === user.id ? { ...n, read: true, clicked: true } : n,
        ),
      }))
      sync(
        supabase
          .from('notifications')
          .update({ read_at: now, clicked_at: now })
          .eq('id', id)
          .eq('user_id', user.id),
      )
    },

    dismissIncoming() {
      stopEverywhere(alertRef.current?.link.split('/').pop())
      setState((s) => ({ ...s, incomingAlert: null }))
    },

    savePushToken(token) {
      if (!user) return
      setState((s) => ({
        ...s,
        users: s.users.map((u) => (u.id === user.id ? { ...u, fcmToken: token } : u)),
      }))
      sync(
        supabase.from('push_tokens').upsert(
          {
            token,
            user_id: user.id,
            platform: 'web',
            last_seen_at: new Date().toISOString(),
          },
          { onConflict: 'token' },
        ),
      )
    },
  }

  return <AppCtx.Provider value={api}>{children}</AppCtx.Provider>
}

export function useApp() {
  const ctx = useContext(AppCtx)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}

export function useL() {
  const { state } = useApp()
  return (en: string, te: string) => (state.lang === 'te' ? te : en)
}

export type { Api, State, NewCategory, NewCrop, NewListing, PlaceRequestInput }
