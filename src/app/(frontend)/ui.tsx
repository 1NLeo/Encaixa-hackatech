import type { ComponentProps, ReactNode } from 'react'
import { initials } from '@/lib/jornada'

const icons = {
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18m-12 5h.01m3-.01h.01m3-.01h.01" />
    </>
  ),
  send: (
    <>
      <path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
      <circle cx="9" cy="7" r="4" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2" />
    </>
  ),
  building: (
    <>
      <path d="M3 21h18M5 21V8l7-4 7 4v13M9 11h.01m6 0h.01M9 15h.01m6 0h.01M10 21v-3h4v3" />
    </>
  ),
  chevronRight: <path d="m9 18 6-6-6-6" />,
  chevronLeft: <path d="m15 18-6-6 6-6" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  arrowUp: <path d="M7 17 17 7M7 7h10v10" />,
  pulse: <path d="M3 12h4l3-7 4 14 3-7h4" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  wallet: (
    <>
      <path d="M19 8V6a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h13a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V7m18 6h-5v4h5" />
      <path d="M17.5 15h.01" />
    </>
  ),
  heart: (
    <path d="M20.8 8.8c0 4.4-8.8 9.5-8.8 9.5S3.2 13.2 3.2 8.8A4.4 4.4 0 0 1 12 8a4.4 4.4 0 0 1 8.8.8Z" />
  ),
  sliders: (
    <>
      <path d="M4 7h4m4 0h8M4 12h10m4 0h2M4 17h3m4 0h9" />
      <circle cx="10" cy="7" r="2" />
      <circle cx="16" cy="12" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  layers: (
    <>
      <path d="m12 2 10 5-10 5L2 7l10-5Zm-9 10 9 5 9-5M3 17l9 5 9-5" />
    </>
  ),
  warning: (
    <>
      <path d="M10.3 4.5 2.8 18a1.4 1.4 0 0 0 1.2 2h16a1.4 1.4 0 0 0 1.2-2L13.7 4.5a2 2 0 0 0-3.4 0Z" />
      <path d="M12 10v3m0 3h.01" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-8h.01" />
    </>
  ),
  phoneOff: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="2" />
      <path d="M11 18h2M4 4l16 16" />
    </>
  ),
  edit: (
    <>
      <path d="m14 5 5 5M4 20l4-.8L20 7a2.8 2.8 0 0 0-4-4L4 15l-1 5ZM13 20h8" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  trash: (
    <>
      <path d="M4 7h16m-10 4v6m4-6v6M9 7V4h6v3m3 0-1 14H7L6 7" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M20.6 11.5a8.6 8.6 0 0 1-13 7.4L3 20l1.3-4.4a8.6 8.6 0 1 1 16.3-4.1Z" />
      <path d="M9 8c-.6-.4-1.3.3-1.3 1.3.1 2.5 3.2 5.5 5.6 5.8 1.2.1 2.1-.6 2-1.2-.1-.3-1.9-1.3-2.3-1.4-.3-.1-.7 1-1.2.7-.9-.4-1.8-1.4-2.2-2.1-.2-.4.7-.8.6-1.2L9 8Z" />
    </>
  ),
  message: (
    <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5 8 8 0 0 1-3.5-.8L4 20l1.8-4.7a8 8 0 0 1-.8-3.8 7.5 7.5 0 1 1 15 0Z" />
  ),
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </>
  ),
  spark: (
    <>
      <path d="m12 2 2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3L12 2Z" />
    </>
  ),
  compare: (
    <>
      <path d="M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path
        d="M11 3h2l1 2.4 2 .9 2.4-1 1.4 1.4-1 2.4.9 2L22 12l-.3 2-2.4 1-.9 2 1 2.4-1.4 1.4-2.4-1-2 .9L13 23h-2l-1-2.4-2-.9-2.4 1-1.4-1.4 1-2.4-.9-2L2 14v-2l2.4-1 .9-2-1-2.4 1.4-1.4 2.4 1 2-.9L11 3Z"
        transform="translate(1 0) scale(.92)"
      />
    </>
  ),
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  pause: <path d="M9 5v14m6-14v14" />,
  reset: <path d="M3 11a9 9 0 1 1 2.6 6.4M3 5v6h6" />,
  lock: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3" />
    </>
  ),
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />,
  flask: (
    <>
      <path d="M9 3h6m-5 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8" />
    </>
  ),
  shield: (
    <>
      <path d="M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  mug: (
    <>
      <path d="M4 8h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6V8Zm13 1h2a2 2 0 1 1 0 4h-2M3 22h17M8 2v3m4-3v3" />
    </>
  ),
}
export type IconName = keyof typeof icons
export function Icon({
  name,
  size = 18,
  className = '',
}: {
  name: IconName
  size?: number
  className?: string
}) {
  return (
    <svg
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[name]}
    </svg>
  )
}

const colors = [
  'bg-[#dbecef] text-[#176b71]',
  'bg-[#e9e2fa] text-[#6a4a9c]',
  'bg-[#ffecd6] text-[#995721]',
  'bg-[#dce9fe] text-[#305f9a]',
  'bg-[#f8e0eb] text-[#a14368]',
  'bg-[#ddf2e7] text-[#287654]',
]
export function Avatar({
  name,
  color = 0,
  small = false,
}: {
  name: string
  color?: number
  small?: boolean
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-extrabold ${small ? 'size-8 text-[11px]' : 'size-10 text-xs'} ${colors[color % colors.length]}`}
    >
      {initials(name)}
    </span>
  )
}
export const panel =
  'rounded-2xl border border-[#e8eef2] bg-white shadow-[0_1px_2px_#1e2a4a0a,0_6px_20px_#1e2a4a08]'
export const button =
  'inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45'
export const primary = `${button} bg-teal text-white hover:bg-[#086c65]`
export const secondary = `${button} border border-line bg-white text-ink hover:bg-[#f0f7f7]`
export const iconButton =
  'inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted transition hover:bg-[#e8f5f3] hover:text-teal'
export const inputClass =
  'min-h-11 w-full rounded-xl border border-line bg-white px-3.5 py-2 text-sm text-ink'
export const tag =
  'inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold'

export function Field({
  label,
  children,
  className = '',
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 text-xs font-bold text-ink ${className}`}>
      {label}
      {children}
    </label>
  )
}
export function Input(props: ComponentProps<'input'>) {
  return <input {...props} className={`${inputClass} ${props.className ?? ''}`} />
}
export function Select(props: ComponentProps<'select'>) {
  return <select {...props} className={`${inputClass} ${props.className ?? ''}`} />
}
export function Title({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children?: ReactNode
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[30px] leading-[1.14] font-extrabold tracking-[-0.045em] text-ink sm:text-[36px]">
          {title}
        </h1>
        <p className="mt-2 text-base text-muted">{subtitle}</p>
      </div>
      {children}
    </div>
  )
}
export function SectionTitle({
  title,
  subtitle,
  icon,
}: {
  title: string
  subtitle?: string
  icon?: IconName
}) {
  return (
    <div className="flex items-center gap-3">
      {icon && (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#e7f5f1] text-teal">
          <Icon name={icon} />
        </span>
      )}
      <div>
        <h2 className="text-lg font-extrabold tracking-[-0.02em] text-ink">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
    </div>
  )
}
export function Empty({
  title,
  text,
  icon = 'calendar',
}: {
  title: string
  text: string
  icon?: IconName
}) {
  return (
    <div className={`${panel} flex flex-col items-center gap-2 px-5 py-12 text-center`}>
      <span className="mb-2 flex size-12 items-center justify-center rounded-xl bg-[#e7f5f1] text-teal">
        <Icon name={icon} size={22} />
      </span>
      <h2 className="font-extrabold">{title}</h2>
      <p className="max-w-sm text-sm text-muted">{text}</p>
    </div>
  )
}
