'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from 'react'
import {
  baseWeek,
  dateKey,
  days,
  longDays,
  weekLabel,
  type Exception,
  type Scenario,
  type Workspace,
} from '@/lib/jornada'
import { getWorkspace, resetDemoWorkspace, saveWorkspace } from './actions'
import {
  Avatar,
  Empty,
  Field,
  Icon,
  Input,
  Select,
  Title,
  iconButton,
  panel,
  primary,
  secondary,
  type IconName,
} from './ui'
import { PresentationBar } from './presentation'
import { getServidorWhatsapp, setServidorWhatsapp, statusWhatsapp } from '@/lib/whatsapp'

const tabs: { label: string; href: string; icon: IconName }[] = [
  { label: 'Grade de Jornada', href: '/', icon: 'calendar' },
  { label: 'Publicação da Grade', href: '/publicacao', icon: 'send' },
  { label: 'Equipe', href: '/equipe', icon: 'users' },
  { label: 'Minha Jornada', href: '/minha-jornada', icon: 'user' },
  { label: 'Conectar WhatsApp', href: '/whatsapp', icon: 'whatsapp' },
]
type Context = {
  state: Workspace | null
  week: string
  setWeek: (week: string) => void
  scenario: Scenario
  setScenario: (s: Scenario) => void
  publicationChoice?: Scenario
  setPublicationChoice: (s?: Scenario) => void
  exception?: Exception
  setException: (e?: Exception) => void
  mutate: (data: FormData, success: string, close?: () => void) => void
  notify: (message: string) => void
  busy: boolean
  ready: boolean
  error: string
  reload: () => void
  whatsapp: Awaited<ReturnType<typeof statusWhatsapp>>
  atualizarWhatsapp: () => void
  servidorWhatsapp: string
}
const WorkspaceContext = createContext<Context | null>(null)
export const useWorkspace = () => useContext(WorkspaceContext)!
const presentationKey = 'encaixa-modo-apresentacao'

export function WorkspaceShell({
  children,
  initial,
}: {
  children: ReactNode
  initial: Workspace | null
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [state, setState] = useState<Workspace | null>(initial)
  const [revision, setRevision] = useState(0)
  const [ready, setReady] = useState(!!initial)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [week, setWeek] = useState(baseWeek)
  const [scenario, setScenario] = useState<Scenario>('base')
  const [publicationChoice, setPublicationChoice] = useState<Scenario>()
  const [resetKey, setResetKey] = useState(0)
  const [textSize, setTextSize] = useState(0)
  const [reduce, setReduce] = useState(false)
  const [exception, setException] = useState<Exception>()
  const [busy, startTransition] = useTransition()
  const [navOpen, setNavOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [presentation, setPresentation] = useState(false)
  const [profile, setProfile] = useState(false)
  const initialized = useRef(false)
  const [whatsapp, setWhatsapp] = useState<Awaited<ReturnType<typeof statusWhatsapp>>>({
    status: 'iniciando',
  })
  const [servidorWhatsapp, setServidorAtual] = useState('')
  const [urlServidor, setUrlServidor] = useState('')
  const consultaWhatsapp = useRef(0)
  const atualizarWhatsapp = useCallback(() => {
    const consulta = ++consultaWhatsapp.current
    void statusWhatsapp().then((dados) => {
      if (consultaWhatsapp.current === consulta) setWhatsapp(dados)
    })
  }, [])
  useEffect(() => {
    const url = getServidorWhatsapp()
    setServidorAtual(url)
    setUrlServidor(url)
    atualizarWhatsapp()
    const timer = window.setInterval(atualizarWhatsapp, 5000)
    return () => {
      consultaWhatsapp.current += 1
      window.clearInterval(timer)
    }
  }, [atualizarWhatsapp])

  function salvarServidor(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    try {
      const url = setServidorWhatsapp(urlServidor)
      setServidorAtual(url)
      setUrlServidor(url)
      setWhatsapp({ status: 'iniciando' })
      atualizarWhatsapp()
    } catch {
      notify('Não foi possível salvar. Informe uma URL HTTP ou HTTPS válida.')
    }
  }

  const indicador = {
    conectado: { texto: 'WhatsApp conectado', cor: 'bg-[#185744] text-white', icone: 'check' },
    aguardando_qr: {
      texto: 'Aguardando QR code',
      cor: 'bg-[#FFC93C] text-[#1E2A4A]',
      icone: 'clock',
    },
    iniciando: {
      texto: 'Consultando WhatsApp',
      cor: 'bg-[#FFC93C] text-[#1E2A4A]',
      icone: 'clock',
    },
    desconectado: {
      texto: 'WhatsApp desconectado',
      cor: 'bg-[#FFC93C] text-[#1E2A4A]',
      icone: 'clock',
    },
    fora_do_ar: { texto: 'Servidor fora do ar', cor: 'bg-[#B42318] text-white', icone: 'warning' },
  } as const
  const conexao = indicador[whatsapp.status]
  const current = tabs.find((tab) => tab.href === pathname) ?? tabs[0]
  function load() {
    setLoadError('')
    startTransition(async () => {
      try {
        const response = await getWorkspace()
        if (response.ok) {
          setState(response.state)
          setRevision(response.revision)
        } else setLoadError(response.error)
      } catch {
        setLoadError('Não foi possível carregar a unidade. Tente novamente.')
      }
      setReady(true)
    })
  }
  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true
      load()
      try {
        const size = Number(localStorage.getItem('encaixa-texto'))
        if ([0, 1, 2].includes(size)) setTextSize(size)
        setReduce(localStorage.getItem('encaixa-sem-animacao') === '1')
      } catch {}
      try {
        setPresentation(sessionStorage.getItem(presentationKey) === '1')
      } catch {}
    }
  }, [])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 4500)
    return () => window.clearTimeout(timer)
  }, [notice])
  function togglePresentation(active: boolean) {
    setPresentation(active)
    setNavOpen(false)
    setProfile(false)
    try {
      sessionStorage.setItem(presentationKey, active ? '1' : '0')
    } catch {}
  }
  function notify(message: string) {
    setError('')
    setNotice(message)
  }
  function resetDemo() {
    setError('')
    startTransition(async () => {
      try {
        const result = await resetDemoWorkspace()
        if (!result.ok) {
          setError(result.error)
          return
        }
        setState(result.state)
        setRevision(result.revision)
        setWeek(baseWeek)
        setScenario('base')
        setPublicationChoice(undefined)
        setException(undefined)
        setNavOpen(false)
        setProfile(false)
        setResetKey((k) => k + 1)
        setLoadError('')
        setNotice('Demo reiniciada. Os dados iniciais foram carregados.')
        router.push('/')
        router.refresh()
      } catch {
        setError('Não foi possível reiniciar. Tente novamente.')
      }
    })
  }
  function mutate(form: FormData, success: string, close?: () => void) {
    setError('')
    setNotice('')
    form.set('revision', String(revision))
    if (!form.has('week')) form.set('week', week)
    if (!form.has('scenario')) form.set('scenario', scenario)
    startTransition(async () => {
      try {
        const response = await saveWorkspace(form)
        if (!response.ok) {
          setError(response.error)
          return
        }
        setState(response.state)
        setRevision(response.revision)
        setNotice(success)
        close?.()
        router.refresh()
      } catch {
        setError('Não foi possível salvar. Tente novamente.')
      }
    })
  }
  return (
    <WorkspaceContext.Provider
      value={{
        state,
        week,
        setWeek,
        scenario,
        setScenario,
        publicationChoice,
        setPublicationChoice,
        exception,
        setException,
        mutate,
        notify,
        busy,
        ready,
        error,
        reload: load,
        whatsapp,
        atualizarWhatsapp,
        servidorWhatsapp,
      }}
    >
      <div
        data-text-size={presentation ? 0 : textSize}
        data-reduce-motion={reduce || undefined}
        className={`bg-canvas text-ink ${presentation ? 'presentation-mode flex h-dvh flex-col overflow-hidden text-[18px]' : 'min-h-screen'} ${pathname === '/minha-jornada' ? 'worker-view' : ''}`}
      >
        {navOpen && (
          <button
            type="button"
            aria-label="Fechar navegação"
            onClick={() => setNavOpen(false)}
            className="fixed inset-0 z-20 bg-ink/40 md:hidden"
          />
        )}
        {!presentation && (
          <aside
            id="navegacao"
            className={`fixed inset-y-0 left-0 z-30 flex w-[232px] flex-col overflow-y-auto bg-[#172b46] text-white md:visible md:translate-x-0 ${navOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'}`}
          >
            <Link
              href="/"
              aria-label="Encaixa — Grade de Jornada"
              onClick={() => setNavOpen(false)}
              className="mx-6 mt-[28px] mb-[30px] flex w-fit items-center"
            >
              <Image
                src="/encaixa-logo.webp"
                width={411}
                height={104}
                alt="Encaixa"
                className="h-[39px] w-auto"
                preload
              />
            </Link>
            <div className="mx-3.5 mb-7 flex min-w-0 items-center gap-2.5 rounded-xl bg-[#213854] px-3 py-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-[#354c67] text-[#c8dae7]">
                <Icon name="building" size={17} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-extrabold">
                  {state?.name ?? 'Restaurante Vizinhança'}
                </p>
                <p className="mt-0.5 text-[10px] text-[#acbfd1]">Unidade demonstrativa</p>
              </div>
            </div>
            <p className="mb-2 px-6 text-[9.5px] font-extrabold tracking-[0.16em] text-[#a6b8cc] uppercase">
              Planejamento
            </p>
            <nav aria-label="Navegação principal" className="flex flex-col gap-1.5 px-3.5">
              {tabs.map((tab) => (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={pathname === tab.href ? 'page' : undefined}
                  onClick={() => setNavOpen(false)}
                  className={`relative flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-[13px] font-bold transition-colors ${pathname === tab.href ? 'bg-teal text-white shadow-[0_3px_8px_#0c1d3760]' : 'text-[#c1d0df] hover:bg-[#263f5c] hover:text-white'}`}
                >
                  <Icon name={tab.icon} size={18} />
                  <span>{tab.label}</span>
                  {pathname === tab.href && (
                    <span className="ml-auto size-1.5 rounded-full bg-[#87e2d5]" />
                  )}
                </Link>
              ))}
              <button
                type="button"
                aria-haspopup="dialog"
                disabled={!state}
                onClick={() => {
                  setNavOpen(false)
                  setSettingsOpen(true)
                }}
                className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-left text-[13px] font-bold text-[#c1d0df] transition-colors hover:bg-[#263f5c] hover:text-white disabled:opacity-50"
              >
                <Icon name="settings" size={18} />
                <span>Configurações</span>
              </button>
            </nav>
            <div className="mt-auto flex flex-col px-3.5 pb-5">
              <Link
                href="/whatsapp"
                aria-live="polite"
                className={`mb-2 flex min-h-11 items-center gap-2 rounded-xl px-3 text-xs font-extrabold ${conexao.cor}`}
              >
                <Icon name={conexao.icone} size={16} /> {conexao.texto}
              </Link>
              <button
                type="button"
                className="mb-2 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[#4a6584] px-1 text-xs font-extrabold text-white hover:bg-[#263f5c]"
                onClick={() => togglePresentation(true)}
              >
                <Icon name="spark" size={14} className="text-[#ffc94d]" /> Modo apresentação
              </button>
              <details className="group mb-4 rounded-xl bg-[#203653] text-white">
                <summary className="flex min-h-11 list-none items-center gap-2 rounded-xl px-3 text-xs font-extrabold [&::-webkit-details-marker]:hidden">
                  <Icon name="settings" size={15} className="text-[#ffc94d]" /> Ajustes da demonstração
                  <Icon
                    name="chevronDown"
                    size={14}
                    className="ml-auto transition-transform group-open:rotate-180"
                  />
                </summary>
                <div className="px-3 pb-3">
                <p className="text-[11px] leading-relaxed text-[#c0cfe0]">
                  Dados fictícios, só para demonstração.
                </p>
                <form onSubmit={salvarServidor} className="my-3 space-y-2">
                  <Field label="Servidor do WhatsApp">
                    <Input
                      className="min-h-11! text-ink"
                      value={urlServidor}
                      type="url"
                      placeholder="http://localhost:3001"
                      onChange={(e) => setUrlServidor(e.target.value)}
                    />
                  </Field>
                  <button type="submit" className={`${primary} min-h-11! w-full`}>
                    Salvar servidor
                  </button>
                </form>
                <div role="group" aria-label="Tamanho do texto" className="mt-3">
                  <p className="mb-1 text-[11px] font-bold">Tamanho do texto</p>
                  <div className="flex gap-1">
                    {['A', 'A+', 'A++'].map((label, i) => (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={textSize === i}
                        className={`min-h-8 flex-1 rounded border border-[#63809d] text-xs font-extrabold ${textSize === i ? 'bg-[#FFC93C] text-ink' : 'text-white hover:bg-[#36516e]'}`}
                        onClick={() => {
                          setTextSize(i)
                          try {
                            localStorage.setItem('encaixa-texto', String(i))
                          } catch {}
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="mt-2 flex min-h-8 cursor-pointer items-center gap-2 text-[11px] font-bold">
                  <input
                    type="checkbox"
                    checked={reduce}
                    onChange={(e) => {
                      setReduce(e.target.checked)
                      try {
                        localStorage.setItem('encaixa-sem-animacao', e.target.checked ? '1' : '0')
                      } catch {}
                    }}
                  />
                  Reduzir animações
                </label>
                <button
                  type="button"
                  className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-[#63809d] text-xs font-extrabold hover:bg-[#36516e]"
                  onClick={resetDemo}
                  disabled={busy}
                >
                  <Icon name="reset" size={14} /> Reiniciar demo
                </button>
                </div>
              </details>
              <div className="flex items-center gap-2.5 border-t border-[#38516d] px-1 pt-4">
                <Avatar name={state?.demo?.manager ?? 'Lorete'} color={0} small />
                <div>
                  <p className="text-[12px] font-extrabold">{state?.demo?.manager ?? 'Lorete'}</p>
                  <p className="text-[10px] text-[#aebfd1]">Gestora da unidade</p>
                </div>
              </div>
            </div>
          </aside>
        )}
        <div
          className={`min-w-0 ${presentation ? 'min-h-0 flex-1 overflow-y-auto' : 'md:ml-[232px]'}`}
        >
          <header
            className={`flex h-[64px] items-center justify-between gap-3 border-b border-[#e8eef2] bg-white/80 px-4 backdrop-blur sm:px-8 lg:px-10 ${presentation ? 'sticky top-0 z-10' : ''}`}
          >
            {presentation ? (
              <Field label="Tela da apresentação" className="flex-row! items-center gap-2">
                <Select
                  aria-label="Tela da apresentação"
                  value={pathname}
                  onChange={(e) => router.push(e.target.value)}
                >
                  {tabs.map((tab) => (
                    <option key={tab.href} value={tab.href}>
                      {tab.label}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : (
              <div className="flex min-w-0 items-center gap-2.5 text-[13px]">
                <button
                  type="button"
                  className={`${iconButton} md:hidden`}
                  aria-label="Abrir navegação"
                  aria-controls="navegacao"
                  aria-expanded={navOpen}
                  onClick={() => setNavOpen(true)}
                >
                  <Icon name="menu" />
                </button>
                <span className="hidden text-muted sm:inline">Planejamento</span>
                <Icon name="chevronRight" size={13} className="hidden text-[#99aabd] sm:block" />
                <span className="truncate font-bold text-ink">{current.label}</span>
              </div>
            )}
            {!presentation && (
              <div className="relative flex items-center gap-3.5">
                <span className="hidden items-center gap-1.5 rounded-full border border-[#dceae7] bg-[#f3f9f7] px-2.5 py-1 text-[10.5px] font-bold text-[#39766e] sm:flex">
                  <span className="size-1.5 rounded-full bg-[#22ab93]" /> Ambiente de teste
                </span>
                <button
                  type="button"
                  aria-label="Perfis de demonstração"
                  aria-expanded={profile}
                  onClick={() => setProfile(!profile)}
                  className="flex items-center gap-1.5 rounded-lg p-0.5 hover:bg-[#edf5f4]"
                >
                  <Avatar name={state?.demo?.manager ?? 'Lorete'} small />
                  <Icon name="chevronDown" size={13} className="text-muted" />
                </button>
                {profile && (
                  <div className="absolute top-12 right-0 z-10 w-52 rounded-lg border border-line bg-white p-2 shadow-lg">
                    <p className="px-2 py-1 text-xs font-bold text-muted">Visões da demonstração</p>
                    {[tabs[0], tabs[3]].map((tab, i) => (
                      <Link
                        href={tab.href}
                        key={tab.href}
                        onClick={() => setProfile(false)}
                        className="flex items-center gap-2 rounded-md px-2 py-2 text-sm font-bold hover:bg-[#ecf7f5]"
                      >
                        <Icon name={tab.icon} size={15} />
                        {i === 0 ? 'Visão da gestão' : 'Visão da equipe'}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </header>
          <main
            id="conteudo"
            tabIndex={-1}
            className="mx-auto max-w-[1440px] px-4 pt-8 pb-12 sm:px-8 lg:px-10 lg:pt-10"
          >
            {loadError ? (
              <>
                <Title title={current.label} subtitle="Planejamento de jornadas do Encaixa" />
                <Empty title="Dados indisponíveis" text={loadError} icon="warning" />
                <button className={`${secondary} mt-4`} type="button" onClick={load}>
                  Tentar novamente
                </button>
              </>
            ) : (
              <div key={resetKey}>
                {state && !state.demo && (
                  <div
                    role="status"
                    className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-[#FFC93C] bg-[#fff8e1] px-4 py-3 text-sm text-[#1E2A4A]"
                  >
                    <Icon name="info" size={18} className="shrink-0" />
                    <p className="min-w-0 flex-1 font-bold">
                      Você está no seu rascunho, com dados antigos. Carregar a demonstração do pitch
                      (Restaurante Vizinhança, 10 pessoas)?
                    </p>
                    <button type="button" className={`${primary} min-h-11!`} onClick={resetDemo}>
                      <Icon name="reset" size={16} /> Carregar demonstração
                    </button>
                  </div>
                )}
                {children}
              </div>
            )}
          </main>
        </div>
        {settingsOpen && state && <Settings unit={state} close={() => setSettingsOpen(false)} />}
        {presentation && (
          <PresentationBar state={state} close={() => togglePresentation(false)} notify={notify} />
        )}
        {(notice || error) && (
          <aside
            role={error ? 'alert' : 'status'}
            className={`fixed right-4 z-[60] flex max-w-[min(92vw,420px)] items-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold shadow-lg ${presentation ? 'top-[70px]' : 'bottom-4'} ${error ? 'border-[#efd597] bg-[#fffae9] text-[#794b05]' : 'border-[#b7e5d8] bg-white text-teal'}`}
          >
            <Icon name={error ? 'warning' : 'check'} />
            {error || notice}
            <button
              type="button"
              className={iconButton}
              aria-label="Fechar aviso"
              onClick={() => {
                setError('')
                setNotice('')
              }}
            >
              <Icon name="close" size={15} />
            </button>
          </aside>
        )}
      </div>
    </WorkspaceContext.Provider>
  )
}

export function WeekPicker() {
  const { week, setWeek } = useWorkspace()
  return (
    <div
      aria-label="Semana de referência"
      className="inline-flex h-10 items-center gap-1 rounded-lg border border-line bg-white px-1 text-ink"
    >
      <button
        aria-label="Semana anterior"
        type="button"
        className={iconButton}
        onClick={() => setWeek(dateKey(week, -7))}
      >
        <Icon name="chevronLeft" size={15} />
      </button>
      <span className="flex items-center gap-2 whitespace-nowrap px-1 text-[13px] font-bold">
        <Icon name="calendar" size={16} className="text-muted" />
        {weekLabel(week)}
      </span>
      <button
        aria-label="Próxima semana"
        type="button"
        className={iconButton}
        onClick={() => setWeek(dateKey(week, 7))}
      >
        <Icon name="chevronRight" size={15} />
      </button>
    </div>
  )
}

export function Modal({
  title,
  subtitle,
  leading,
  badge,
  footer,
  children,
  close,
  wide = false,
  side = false,
  expanded = false,
}: {
  title: string
  subtitle?: string
  leading?: ReactNode
  badge?: ReactNode
  footer?: ReactNode
  children: ReactNode
  close: () => void
  wide?: boolean
  side?: boolean
  expanded?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    el?.showModal()
    return () => {
      el?.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      className={`overflow-y-auto border border-line bg-white text-ink shadow-xl backdrop:bg-[#142944]/50 ${side ? 'my-0 mr-0 ml-auto h-dvh max-h-dvh w-full max-w-[470px] rounded-l-2xl' : `m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] rounded-2xl ${expanded ? 'max-w-[1280px]' : wide ? 'max-w-[820px]' : 'max-w-[520px]'}`}`}
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-white px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {leading}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2 id="modal-title" className="text-lg font-extrabold">
                {title}
              </h2>
              {badge}
            </div>
            {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
          </div>
        </div>
        <button type="button" aria-label="Fechar" className={iconButton} onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      <div className="p-5 sm:p-6">{children}</div>
      {footer && (
        <div className="sticky bottom-0 z-10 flex flex-wrap justify-end gap-2 border-t border-line bg-white px-5 py-3.5 sm:px-6">
          {footer}
        </div>
      )}
    </dialog>
  )
}

export function SaveForm({
  op,
  success,
  close,
  children,
  label = 'Salvar alterações',
  params,
}: {
  op: string
  success: string
  close?: () => void
  children?: ReactNode
  label?: string
  params?: Record<string, string>
}) {
  const { mutate, busy, error } = useWorkspace()
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    data.set('op', op)
    for (const [name, value] of Object.entries(params ?? {})) data.set(name, value)
    mutate(data, success, close)
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      {children}
      {error && (
        <p role="alert" className="rounded-lg bg-[#fff6df] p-3 text-xs font-bold text-[#825100]">
          {error}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        {close && (
          <button type="button" className={secondary} onClick={close}>
            Cancelar
          </button>
        )}
        <button type="submit" disabled={busy} className={primary} data-presentation-primary>
          {busy ? 'Salvando…' : label}
        </button>
      </div>
    </form>
  )
}

function Settings({ unit, close }: { unit: Workspace; close: () => void }) {
  const { mutate, busy } = useWorkspace()
  const [tab, setTab] = useState<'unit' | 'demand' | 'whatsapp'>('unit')
  return (
    <Modal
      title="Configurações"
      subtitle="Defina as premissas comuns aos cenários."
      close={close}
      wide
    >
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Seções de configurações">
        <button
          type="button"
          aria-pressed={tab === 'unit'}
          className={tab === 'unit' ? primary : secondary}
          onClick={() => setTab('unit')}
        >
          Dados da unidade
        </button>
        <button
          type="button"
          aria-pressed={tab === 'demand'}
          className={tab === 'demand' ? primary : secondary}
          onClick={() => setTab('demand')}
        >
          Faixas de cobertura
        </button>
        <button
          type="button"
          aria-pressed={tab === 'whatsapp'}
          className={tab === 'whatsapp' ? primary : secondary}
          onClick={() => setTab('whatsapp')}
        >
          <Icon name="whatsapp" size={17} /> WhatsApp da empresa
        </button>
      </div>
      {tab === 'whatsapp' ? (
        <section aria-label="WhatsApp da empresa" className={`${panel} p-4 sm:p-5`}>
          <div className="flex flex-wrap items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#0d625a] text-white">
              <Icon name="whatsapp" size={25} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-extrabold">WhatsApp da empresa</h3>
              <Link href="/whatsapp" onClick={close} className={secondary}>
                Conectar WhatsApp
              </Link>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Conecte o servidor do notebook para enviar avisos e relatórios pela demonstração.
          </p>
          <h4 className="mt-5 text-sm font-extrabold">Modelos de mensagem</h4>
          <ul className="mt-2 divide-y divide-line rounded-lg border border-line">
            {['Escala publicada', 'Sua escala mudou', 'Relatório da semana para a gestão'].map(
              (model) => (
                <li
                  key={model}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm font-bold"
                >
                  <span>{model}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f5ef] px-2.5 py-1 text-xs font-extrabold text-[#185744]">
                    <Icon name="check" size={13} /> Aprovado (simulado)
                  </span>
                </li>
              ),
            )}
          </ul>
        </section>
      ) : tab === 'unit' ? (
        <>
          <SaveForm op="settings" success="Configuração da unidade atualizada.">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nome da unidade">
                <Input name="name" maxLength={70} defaultValue={unit.name} required />
              </Field>
              <Field label="Funções (separadas por vírgula)">
                <Input name="roles" maxLength={350} defaultValue={unit.roles.join(', ')} required />
              </Field>
              <Field label="Abertura">
                <Input name="open" type="time" defaultValue={unit.open} required />
              </Field>
              <Field label="Fechamento">
                <Input name="close" type="time" defaultValue={unit.close} required />
              </Field>
              <Field label="Função do reforço (contratação simulada)">
                <Input name="hireRole" maxLength={32} defaultValue={unit.hireRole} required />
              </Field>
              <Field label="Salário mensal do reforço (R$)">
                <Input
                  name="hirePay"
                  type="number"
                  min={0}
                  step=".01"
                  defaultValue={unit.hirePay ?? ''}
                />
              </Field>
              <Field label="Orçamento semanal (R$)">
                <Input
                  name="budget"
                  type="number"
                  min={0}
                  step=".01"
                  defaultValue={unit.budget ?? ''}
                />
              </Field>
            </div>
          </SaveForm>
          <div className="mt-4 border-t border-line pt-3">
            <p className="mb-2 text-xs text-muted">
              Use a versão bruta desta semana como modelo inicial das outras semanas.
            </p>
            <SaveForm
              op="reference"
              success="Semana de referência reutilizável atualizada."
              label="Usar semana como referência"
            />
          </div>
        </>
      ) : (
        <>
          <ul className="mb-4 max-h-48 divide-y divide-line overflow-y-auto">
            {unit.demands.map((d, i) => (
              <li
                key={`${d.day}-${d.role}-${d.start}`}
                className="flex items-center justify-between gap-2 py-1.5 text-xs"
              >
                <span>
                  {days[d.day]} · {d.role} · {d.start}–{d.end} · mínimo {d.min} / meta {d.goal}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  aria-label={`Excluir faixa ${days[d.day]} ${d.role} ${d.start}`}
                  className={iconButton}
                  onClick={() => {
                    const f = new FormData()
                    f.set('op', 'demand')
                    f.set('remove', String(i))
                    mutate(f, 'Faixa removida.')
                  }}
                >
                  <Icon name="trash" size={15} />
                </button>
              </li>
            ))}
          </ul>
          <SaveForm op="demand" success="Faixa de cobertura salva." label="Salvar faixa">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Field label="Dia">
                <Select name="day" defaultValue="5">
                  {longDays.map((d, i) => (
                    <option key={d} value={i}>
                      {d}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Função">
                <Select name="role">
                  {unit.roles.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Início">
                <Input type="time" name="start" defaultValue="12:00" required />
              </Field>
              <Field label="Fim">
                <Input type="time" name="end" defaultValue="14:00" required />
              </Field>
              <Field label="Mínimo">
                <Input type="number" name="min" min={0} max={30} defaultValue={3} required />
              </Field>
              <Field label="Meta">
                <Input type="number" name="goal" min={0} max={30} defaultValue={3} required />
              </Field>
            </div>
            <p className="text-xs text-muted">
              Salve com o mesmo dia, função e horário para atualizar uma faixa existente.
            </p>
          </SaveForm>
        </>
      )}
    </Modal>
  )
}
