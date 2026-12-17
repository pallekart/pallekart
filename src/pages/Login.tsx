import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Leaf, LockKeyhole, Phone, ShieldCheck, ShoppingBasket, Store } from 'lucide-react'
import { useApp, useL } from '../lib/store'
import { homeFor } from '../lib/home'
import { Btn, Field, Note, ScreenHeader } from '../components/ui'

export default function Login() {
  const { login } = useApp()
  const L = useL()
  const nav = useNavigate()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [forgot, setForgot] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    try {
      const found = await login(phone, password)
      nav(homeFor(found.activeRole), { replace: true })
    } catch (err) {
      setError((err as Error).message)
    }
  }

  function demo(p: string) {
    setPhone(p)
    setPassword('demo1234')
    setError('')
  }

  return (
    <div className="app-shell">
      <ScreenHeader title={L('Log in', 'లాగిన్')} back="/" />
      <div className="flex-1 px-5 py-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-14 w-14 place-items-center rounded-[20px] bg-gradient-to-br from-leaf-500 via-leaf-700 to-leaf-900 text-white shadow-[0_16px_30px_-14px_rgba(25,102,60,0.75)] ring-1 ring-inset ring-white/20">
            <Leaf size={26} strokeWidth={2.2} />
          </div>
          <div>
            <h2 className="text-[24px] font-extrabold tracking-[-0.03em]">{L('Welcome back', 'మళ్లీ స్వాగతం')}</h2>
            <p className="text-[12.5px] font-medium text-stone-500">{L('Log in with your phone number', 'ఫోన్ నంబర్‌తో లాగిన్ అవ్వండి')}</p>
          </div>
        </div>

        <form onSubmit={submit} className="card space-y-4 p-4">
          <Field label={L('Phone number', 'ఫోన్ నంబర్')}>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-stone-400">+91</span>
              <input
                className="input pl-12"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="9xxxxxxxxx"
                autoComplete="tel"
              />
              <Phone size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-300" />
            </div>
          </Field>

          <Field label={L('Password', 'పాస్‌వర్డ్')}>
            <div className="relative">
              <input
                className="input pr-11"
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400"
                aria-label="Show password"
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </Field>

          {error && <Note tone="red">{error}</Note>}

          <Btn type="submit" disabled={phone.length !== 10 || password.length < 6}>
            <LockKeyhole size={16} /> {L('Log in', 'లాగిన్')}
          </Btn>
        </form>

        <div className="mt-4 flex items-center justify-between text-sm">
          <button className="font-medium text-leaf-800" onClick={() => setForgot((f) => !f)}>
            {L('Forgot password?', 'పాస్‌వర్డ్ మర్చిపోయారా?')}
          </button>
          <Link to="/signup" className="font-medium text-stone-600">
            {L('New account', 'కొత్త ఖాతా')}
          </Link>
        </div>

        {forgot && (
          <div className="mt-4">
            <Note tone="amber">
              {L(
                'No SMS in the pilot. Tap Forgot password, then call the helpline. The admin checks your name and village, and reads you a one-time reset code.',
                'పైలట్‌లో SMS లేదు. "పాస్‌వర్డ్ మర్చిపోయారా?" నొక్కి హెల్ప్‌లైన్‌కు కాల్ చేయండి. అడ్మిన్ మీ పేరు, ఊరు నిర్ధారించి ఒకసారి వాడే రీసెట్ కోడ్ చెబుతారు.',
              )}
            </Note>
          </div>
        )}

        <div className="card mt-6 p-4">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-stone-400">
            {L('Try a demo login', 'డెమో లాగిన్ ప్రయత్నించండి')}
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <button className="flex flex-col items-center gap-1.5 rounded-2xl border border-stone-200/80 bg-stone-50/70 px-2 py-2.5 text-[11px] font-bold text-stone-700 transition hover:border-leaf-300 hover:bg-leaf-50 active:scale-95" onClick={() => demo('9000000055')}>
              <span className="icon-tile h-8 w-8 rounded-xl"><ShoppingBasket size={15} /></span>
              {L('Buyer', 'కొనుగోలుదారు')}
            </button>
            <button className="flex flex-col items-center gap-1.5 rounded-2xl border border-stone-200/80 bg-stone-50/70 px-2 py-2.5 text-[11px] font-bold text-stone-700 transition hover:border-leaf-300 hover:bg-leaf-50 active:scale-95" onClick={() => demo('9800000021')}>
              <span className="icon-tile h-8 w-8 rounded-xl"><Store size={15} /></span>
              {L('Seller', 'విక్రేత')}
            </button>
            <button className="flex flex-col items-center gap-1.5 rounded-2xl border border-stone-200/80 bg-stone-50/70 px-2 py-2.5 text-[11px] font-bold text-stone-700 transition hover:border-leaf-300 hover:bg-leaf-50 active:scale-95" onClick={() => demo('9000000000')}>
              <span className="icon-tile h-8 w-8 rounded-xl"><ShieldCheck size={15} /></span>
              {L('Admin', 'అడ్మిన్')}
            </button>
          </div>
          <p className="mt-2.5 flex items-center gap-1.5 text-[10.5px] text-stone-400">
            <LockKeyhole size={11} /> {L('Password for all demos: demo1234', 'అన్ని డెమోల పాస్‌వర్డ్: demo1234')}
          </p>
        </div>
      </div>
    </div>
  )
}
