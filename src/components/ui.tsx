import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  BellRing,
  Inbox,
  Leaf,
  PackageOpen,
  ReceiptText,
  Search,
  ShoppingBasket,
  Sprout,
  Star,
  X,
} from 'lucide-react'
import { useL } from '../lib/store'

export function cx(...parts: (string | false | undefined | null)[]) {
  return parts.filter(Boolean).join(' ')
}

type BtnProps = {
  children: ReactNode
  to?: string
  onClick?: () => void
  variant?: 'primary' | 'soft' | 'ghost' | 'danger'
  className?: string
  disabled?: boolean
  type?: 'button' | 'submit'
  full?: boolean
}

export function Btn({
  children,
  to,
  onClick,
  variant = 'primary',
  className,
  disabled,
  type = 'button',
  full = true,
}: BtnProps) {
  const cls = cx(
    variant === 'primary' && 'btn-primary',
    variant === 'soft' && 'btn-soft',
    variant === 'ghost' && 'btn-ghost',
    variant === 'danger' && 'btn-danger',
    full && 'w-full',
    className,
  )
  if (to && !disabled) {
    return (
      <Link to={to} className={cls} onClick={onClick}>
        {children}
      </Link>
    )
  }
  return (
    <button type={type} className={cls} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  )
}

export function ScreenHeader({
  title,
  subtitle,
  back,
  right,
}: {
  title: string
  subtitle?: string
  back?: string
  right?: ReactNode
}) {
  return (
    <div className="glass-header">
      {back && (
        <Link
          to={back}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-white/80 bg-white text-stone-700 shadow-[0_1px_2px_rgba(16,40,24,0.06),0_8px_20px_-12px_rgba(16,40,24,0.25)] transition hover:bg-stone-50 active:scale-95"
          aria-label="Back"
        >
          <ArrowLeft size={18} strokeWidth={2.4} />
        </Link>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[18px] font-extrabold leading-tight tracking-[-0.025em] text-stone-900">
          {title}
        </h1>
        {subtitle && <p className="truncate text-[11.5px] font-medium text-stone-500">{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}

export function Stars({ value, size = 13 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-amber-500">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          strokeWidth={2}
          className={i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-stone-300'}
        />
      ))}
    </span>
  )
}

const STATUS: Record<string, { en: string; te: string; cls: string; dot: string }> = {
  REQUESTED: { en: 'Waiting', te: 'వేచి ఉంది', cls: 'bg-amber-50 text-amber-800 border-amber-200/80', dot: 'bg-amber-500' },
  COUNTER_OFFERED: { en: 'New offer', te: 'కొత్త ఆఫర్', cls: 'bg-sky-50 text-sky-800 border-sky-200/80', dot: 'bg-sky-500' },
  SELLER_ACCEPTED: { en: 'Ready to confirm', te: 'మీరు ఖరారు చేయాలి', cls: 'bg-leaf-50 text-leaf-800 border-leaf-200/80', dot: 'bg-leaf-500' },
  AWAITING_SELLER: { en: 'Seller check', te: 'విక్రేత చెక్', cls: 'bg-amber-50 text-amber-800 border-amber-200/80', dot: 'bg-amber-500' },
  CONFIRMED: { en: 'Confirmed', te: 'ఖరారు', cls: 'bg-leaf-50 text-leaf-800 border-leaf-200/80', dot: 'bg-leaf-500' },
  HANDOVER_PENDING: { en: 'Handover', te: 'అప్పగింత', cls: 'bg-violet-50 text-violet-800 border-violet-200/80', dot: 'bg-violet-500' },
  COMPLETED: { en: 'Completed', te: 'పూర్తయింది', cls: 'bg-stone-100 text-stone-700 border-stone-200/80', dot: 'bg-stone-500' },
  CANCELLED: { en: 'Cancelled', te: 'రద్దు', cls: 'bg-stone-100 text-stone-500 border-stone-200/80', dot: 'bg-stone-400' },
  EXPIRED: { en: 'Expired', te: 'గడువు ముగిసింది', cls: 'bg-stone-100 text-stone-500 border-stone-200/80', dot: 'bg-stone-400' },
  REJECTED: { en: 'Not available', te: 'అందుబాటులో లేదు', cls: 'bg-red-50 text-red-700 border-red-200/80', dot: 'bg-red-500' },
  DISPUTED: { en: 'Problem reported', te: 'సమస్య నమోదైంది', cls: 'bg-red-50 text-red-700 border-red-200/80', dot: 'bg-red-500' },
  ACTIVE: { en: 'Live', te: 'లైవ్', cls: 'bg-leaf-50 text-leaf-800 border-leaf-200/80', dot: 'bg-leaf-500' },
  PAUSED: { en: 'Paused', te: 'ఆపబడింది', cls: 'bg-stone-100 text-stone-500 border-stone-200/80', dot: 'bg-stone-400' },
  SOLD_OUT: { en: 'Sold out', te: 'అయిపోయింది', cls: 'bg-stone-100 text-stone-500 border-stone-200/80', dot: 'bg-stone-400' },
  PENDING: { en: 'Pending', te: 'పెండింగ్', cls: 'bg-amber-50 text-amber-800 border-amber-200/80', dot: 'bg-amber-500' },
  VERIFIED: { en: 'Verified', te: 'ధృవీకరించబడింది', cls: 'bg-leaf-50 text-leaf-800 border-leaf-200/80', dot: 'bg-leaf-500' },
}

export function StatusPill({ status, className }: { status: string; className?: string }) {
  const L = useL()
  const info = STATUS[status] ?? {
    en: status.replace(/_/g, ' ').toLowerCase(),
    te: status,
    cls: 'bg-stone-100 text-stone-600 border-stone-200',
    dot: 'bg-stone-400',
  }
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10.5px] font-bold tracking-[0.01em]',
        info.cls,
        className,
      )}
    >
      <span className={cx('h-1.5 w-1.5 rounded-full', info.dot)} />
      {L(info.en, info.te)}
    </span>
  )
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[11.5px] leading-relaxed text-stone-500">{hint}</span>}
    </label>
  )
}

export function Note({
  tone = 'leaf',
  children,
}: {
  tone?: 'leaf' | 'amber' | 'red' | 'sky'
  children: ReactNode
}) {
  const cls =
    tone === 'amber'
      ? 'border-amber-200/80 bg-gradient-to-br from-amber-50 to-orange-50/60 text-amber-900'
      : tone === 'red'
        ? 'border-red-200/80 bg-gradient-to-br from-red-50 to-rose-50/60 text-red-800'
        : tone === 'sky'
          ? 'border-sky-200/80 bg-gradient-to-br from-sky-50 to-cyan-50/60 text-sky-900'
          : 'border-leaf-200/80 bg-gradient-to-br from-leaf-50 to-emerald-50/60 text-leaf-900'
  return (
    <div className={cx('rounded-2xl border px-3.5 py-3 text-[12.5px] leading-relaxed shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]', cls)}>
      {children}
    </div>
  )
}

const EMPTY_ICONS: Record<string, typeof Leaf> = {
  '🌾': Sprout,
  '📥': Inbox,
  '🧾': ReceiptText,
  '🔔': BellRing,
  '🧺': ShoppingBasket,
  '🔍': Search,
  '🌱': Sprout,
}

export function Empty({
  emoji = '🌾',
  title,
  text,
  action,
}: {
  emoji?: string
  title: string
  text?: string
  action?: ReactNode
}) {
  const Icon = EMPTY_ICONS[emoji] ?? PackageOpen
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      <div className="icon-tile h-16 w-16 rounded-[22px]">
        <Icon size={28} strokeWidth={1.8} />
      </div>
      <p className="mt-4 text-[15px] font-extrabold tracking-[-0.01em] text-stone-800">{title}</p>
      {text && <p className="mt-1.5 max-w-xs text-[12.5px] leading-relaxed text-stone-500">{text}</p>}
      {action && <div className="mt-5 w-full">{action}</div>}
    </div>
  )
}

export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/45 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="sheet-in max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-[32px] border border-white/70 bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-20px_60px_-20px_rgba(16,40,24,0.35)] sm:rounded-[32px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-stone-200 sm:hidden" />
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[17px] font-extrabold tracking-[-0.02em] text-stone-900">{title}</h3>
          <button
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-full bg-stone-100 text-stone-500 transition hover:bg-stone-200"
            aria-label="Close"
          >
            <X size={16} strokeWidth={2.4} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function PriceRow({
  label,
  value,
  strong,
}: {
  label: string
  value: string
  strong?: boolean
}) {
  return (
    <div
      className={cx(
        'flex items-center justify-between gap-3 py-2 text-sm',
        strong && 'mt-1 border-t border-dashed border-stone-200 pt-3 text-base font-extrabold text-stone-900',
      )}
    >
      <span className={strong ? '' : 'text-stone-500'}>{label}</span>
      <span className={strong ? 'text-leaf-800' : 'text-right font-semibold text-stone-800'}>{value}</span>
    </div>
  )
}
