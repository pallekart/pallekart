import { useNavigate } from 'react-router-dom'
import { BadgeCheck, ChevronRight, Globe2, LogOut, Phone, ShieldAlert, Sprout, Store, UserRound } from 'lucide-react'
import { VILLAGE_BY_ID, villageLabel } from '../lib/data'
import { useApp, useL } from '../lib/store'
import { AppFrame } from '../components/AppFrame'
import { Btn, Note, ScreenHeader, StatusPill } from '../components/ui'

export default function Profile() {
  const { state, user, setLang, switchRole, applySeller, logout } = useApp()
  const L = useL()
  const nav = useNavigate()
  if (!user) return null
  const village = VILLAGE_BY_ID[user.villageId]

  return (
    <AppFrame>
      <ScreenHeader title={L('Profile', 'ప్రొఫైల్')} subtitle={L('One account. Buy or sell.', 'ఒకే ఖాతా. కొనండి లేదా అమ్మండి.')} />
      <div className="flex-1 space-y-3 px-4 py-4">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-leaf-800 via-leaf-900 to-leaf-950 p-4 text-white shadow-[0_24px_48px_-24px_rgba(11,42,27,0.8)] ring-1 ring-inset ring-white/10">
          <div className="pointer-events-none absolute -right-12 -top-14 h-44 w-44 rounded-full bg-leaf-400/20 blur-2xl" />
          <div className="relative flex items-center gap-3.5">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-[22px] border border-white/25 bg-white/15 text-xl font-extrabold text-white shadow-inner backdrop-blur">
              {user.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[20px] font-extrabold leading-tight tracking-[-0.025em]">{user.name}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[12px] font-medium text-leaf-100/85">
                <Phone size={12} /> +91 {user.phone}
                {user.phoneVerified && <BadgeCheck size={14} className="text-emerald-300" />}
              </p>
              <p className="mt-0.5 text-[11.5px] text-leaf-100/70">
                {villageLabel(village, state.lang)}
              </p>
            </div>
          </div>
          <div className="relative mt-4 flex flex-wrap gap-1.5">
            <span className={user.phoneVerified ? 'rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10.5px] font-bold text-leaf-50 backdrop-blur' : 'rounded-full border border-amber-300/30 bg-amber-400/20 px-2.5 py-1 text-[10.5px] font-bold text-amber-100 backdrop-blur'}>
              {user.phoneVerified ? L('Phone verified', 'ఫోన్ ధృవీకరించబడింది') : L('Phone not verified', 'ఫోన్ ధృవీకరణ లేదు')}
            </span>
            {user.roles.map((r) => (
              <span key={r} className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10.5px] font-bold text-leaf-50 backdrop-blur">
                {r === 'BUYER' ? L('Buyer', 'కొనుగోలుదారు') : r === 'SELLER' ? L('Seller', 'విక్రేత') : L('Admin', 'అడ్మిన్')}
              </span>
            ))}
            {user.sellerStatus !== 'NONE' && (
              <StatusPill status={user.sellerStatus} />
            )}
          </div>
          {!user.phoneVerified && (
            <div className="relative mt-3">
              <Note tone="amber">
                {L('Admin will call your number to verify it. Until then you can browse and order.', 'ధృవీకరణ కోసం అడ్మిన్ కాల్ చేస్తారు. అప్పటి వరకు మీరు చూడవచ్చు, ఆర్డర్ చేయవచ్చు.')}
              </Note>
            </div>
          )}
        </div>

        <div className="card divide-y divide-stone-100 overflow-hidden">
          <div className="flex items-center justify-between p-4">
            <span className="inline-flex items-center gap-2.5 text-[13px] font-bold text-stone-700">
              <span className="icon-tile h-8 w-8 rounded-xl"><Globe2 size={15} /></span> {L('Language', 'భాష')}
            </span>
            <div className="flex gap-1.5">
              <button onClick={() => setLang('en')} className={`rounded-full px-3 py-1 text-xs font-semibold ${state.lang === 'en' ? 'bg-leaf-700 text-white' : 'bg-stone-100 text-stone-600'}`}>English</button>
              <button onClick={() => setLang('te')} className={`rounded-full px-3 py-1 text-xs font-semibold ${state.lang === 'te' ? 'bg-leaf-700 text-white' : 'bg-stone-100 text-stone-600'}`}>తెలుగు</button>
            </div>
          </div>

          {user.roles.includes('BUYER') && user.roles.includes('SELLER') && (
            <div className="flex items-center justify-between p-4">
              <span className="inline-flex items-center gap-2.5 text-[13px] font-bold text-stone-700">
                <span className="icon-tile h-8 w-8 rounded-xl"><UserRound size={15} /></span> {L('Active role', 'ప్రస్తుత పాత్ర')}
              </span>
              <div className="flex gap-1.5">
                <button onClick={() => { switchRole('BUYER'); nav('/b') }} className={`rounded-full px-3 py-1 text-xs font-semibold ${user.activeRole === 'BUYER' ? 'bg-leaf-700 text-white' : 'bg-stone-100 text-stone-600'}`}>{L('Buying', 'కొనడం')}</button>
                <button onClick={() => { switchRole('SELLER'); nav('/s') }} className={`rounded-full px-3 py-1 text-xs font-semibold ${user.activeRole === 'SELLER' ? 'bg-leaf-700 text-white' : 'bg-stone-100 text-stone-600'}`}>{L('Selling', 'అమ్మడం')}</button>
              </div>
            </div>
          )}

          {user.roles.includes('SELLER') && (
            <button onClick={() => { switchRole('SELLER'); nav('/s') }} className="flex w-full items-center justify-between p-4 text-left transition hover:bg-leaf-50/40">
              <span className="inline-flex items-center gap-2.5 text-[13px] font-bold text-stone-700">
                <span className="icon-tile h-8 w-8 rounded-xl"><Store size={15} /></span> {L('My listings and requests', 'నా లిస్టింగ్‌లు, రిక్వెస్ట్‌లు')}
              </span>
              <ChevronRight size={16} className="text-stone-300" />
            </button>
          )}

          {user.activeRole !== 'ADMIN' && !user.roles.includes('SELLER') && (
            <button onClick={applySeller} className="flex w-full items-center justify-between p-4 text-left transition hover:bg-leaf-50/40">
              <span className="inline-flex items-center gap-2.5 text-[13px] font-bold text-stone-700">
                <span className="icon-tile-dark h-8 w-8 rounded-xl"><Sprout size={15} /></span> {L('Become a seller', 'విక్రేత అవ్వండి')}
              </span>
              <ChevronRight size={16} className="text-stone-300" />
            </button>
          )}

          <a href="tel:+919000000000" className="flex items-center justify-between p-4 transition hover:bg-stone-50">
            <span className="inline-flex items-center gap-2.5 text-[13px] font-bold text-stone-700">
              <span className="icon-tile h-8 w-8 rounded-xl"><ShieldAlert size={15} /></span> {L('Pilot helpline', 'పైలట్ హెల్ప్‌లైన్')}
            </span>
            <span className="text-xs font-semibold text-leaf-800">+91 90000 00000</span>
          </a>
        </div>

        <div className="card p-4">
          <p className="text-xs leading-relaxed text-stone-500">
            {L(
              'Village Agri Connect pilot · Free-tier build · Guntur district. The app does not guarantee quality, run transport or hold money.',
              'Village Agri Connect పైలట్ · ఉచిత వెర్షన్ · గుంటూరు జిల్లా. యాప్ నాణ్యతకు హామీ ఇవ్వదు, రవాణా నడపదు, డబ్బు దగ్గర పెట్టుకోదు.',
            )}
          </p>
        </div>

        <Btn variant="ghost" onClick={() => { logout(); nav('/', { replace: true }) }}>
          <LogOut size={16} /> {L('Sign out', 'సైన్ అవుట్')}
        </Btn>

        <div className="h-2" />
      </div>
    </AppFrame>
  )
}
