import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, Camera, HandCoins, Languages, Leaf, MapPin, ShieldCheck } from 'lucide-react'
import { useApp, useL } from '../lib/store'
import { homeFor } from '../lib/home'
import { Btn } from '../components/ui'

export default function Welcome() {
  const { state, setLang, user } = useApp()
  const L = useL()
  const nav = useNavigate()

  if (user) return <Navigate to={homeFor(user.activeRole)} replace />

  return (
    <div className="app-shell min-h-[100dvh]">
      <div className="relative h-[46vh] min-h-[310px] w-full overflow-hidden sm:rounded-t-[2.5rem]">
        <img src="/crops/gaddi.jpg" alt="Fresh green fodder bundle on a village farm" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-leaf-950 via-leaf-900/55 to-stone-900/25" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm backdrop-blur-md">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-leaf-800">
              <Leaf size={12} strokeWidth={2.5} />
            </span>
            Village Agri Connect
          </span>
          <button
            onClick={() => setLang(state.lang === 'en' ? 'te' : 'en')}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-md transition active:scale-95"
          >
            <Languages size={14} /> {state.lang === 'en' ? 'తెలుగు' : 'English'}
          </button>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-5 pb-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-leaf-50 backdrop-blur">
            <MapPin size={12} /> Guntur district
          </span>
          <h1 className="mt-2.5 text-[34px] font-extrabold leading-[1.05] tracking-[-0.035em] text-white">
            {L('Direct from the farmer', 'రైతు నుంచి నేరుగా')}
          </h1>
          <p className="mt-2.5 max-w-sm text-[13px] leading-relaxed text-leaf-50/85">
            {L(
              'Crops, grass, vegetables and fruits from villages near you. See the real photo, agree the price, get it delivered or pick it up.',
              'మీ ఊరి దగ్గర రైతుల నుంచి పంటలు, గడ్డి, కూరగాయలు, పండ్లు. నిజమైన ఫోటో చూసి, ధర మాట్లాడుకుని, ఇంటికి తెప్పించుకోండి లేదా పొలం నుంచి తీసుకోండి.',
            )}
          </p>
        </div>
      </div>

      <div className="relative -mt-6 flex flex-1 flex-col rounded-t-[32px] border-t border-white/60 bg-cream px-5 pb-7 pt-6 shadow-[0_-18px_40px_-24px_rgba(10,25,15,0.4)]">
        <div className="space-y-2.5">
          <Feature
            icon={<Camera size={18} />}
            title={L('Real photos, real stock', 'నిజమైన ఫోటోలు, నిజమైన స్టాక్')}
            text={L('Farmers post what they have today. Stock is checked again when you order.', 'రైతులు ఈరోజు ఉన్న సరుకును ఫోటోతో పెడతారు. మీరు ఆర్డర్ చేసినప్పుడు స్టాక్ మళ్లీ చెక్ చేస్తారు.')}
          />
          <Feature
            icon={<MapPin size={18} />}
            title={L('Your village, your radius', 'మీ ఊరు, మీ దూరం')}
            text={L('Find sellers within 5, 10 or 25 km. Exact farm pin comes after both sides confirm.', '5, 10 లేదా 25 కి.మీ లో విక్రేతలు. రెండు వైపులా ఖరారు అయ్యాకే ఖచ్చితమైన పొలం చిరునామా వస్తుంది.')}
          />
          <Feature
            icon={<HandCoins size={18} />}
            title={L('No middleman, no app money', 'దళారీలు లేరు, యాప్ డబ్బు తీసుకోదు')}
            text={L('Agree a price in the app. Pay the farmer directly by cash or UPI.', 'యాప్‌లో ధర ఖరారు చేయండి. రైతుకు నేరుగా నగదు లేదా UPI లో చెల్లించండి.')}
          />
        </div>

        <div className="mt-6 space-y-2.5">
          <Btn onClick={() => nav('/signup')}>
            {L('Create account', 'ఖాతా తెరవండి')} <ArrowRight size={17} />
          </Btn>
          <Btn variant="ghost" onClick={() => nav('/login')}>
            {L('I already have an account', 'నాకు ఖాతా ఉంది')}
          </Btn>
        </div>

        <div className="mt-5 rounded-2xl border border-leaf-800/30 bg-gradient-to-br from-leaf-800 to-leaf-950 p-4 text-white shadow-[0_18px_36px_-22px_rgba(11,42,27,0.8)]">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-leaf-200">
            <ShieldCheck size={14} /> {L('Pilot demo accounts', 'పైలట్ డెమో ఖాతాలు')}
          </p>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-leaf-50/85">
            {L(
              'Buyer: 9000000055 · Seller: 9800000021 · Admin: 9000000000 · Password: demo1234',
              'కొనుగోలుదారు: 9000000055 · విక్రేత: 9800000021 · అడ్మిన్: 9000000000 · పాస్‌వర్డ్: demo1234',
            )}
          </p>
        </div>
        <p className="mt-4 text-center text-[10.5px] font-medium uppercase tracking-[0.12em] text-stone-400">
          {L('Pilot version · Guntur district', 'పైలట్ వెర్షన్ · గుంటూరు జిల్లా')}
        </p>
        <div className="h-1" />
      </div>
    </div>
  )
}

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-stone-200/70 bg-white/80 p-3 shadow-[0_1px_2px_rgba(16,40,24,0.04)]">
      <div className="icon-tile h-10 w-10">{icon}</div>
      <div className="min-w-0">
        <p className="text-[13.5px] font-bold tracking-[-0.01em] text-stone-800">{title}</p>
        <p className="mt-0.5 text-[12px] leading-relaxed text-stone-500">{text}</p>
      </div>
    </div>
  )
}
