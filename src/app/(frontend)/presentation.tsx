import { useEffect, useState } from 'react'
import { baseWeek, changesBetween, latest, rowsFor, type Workspace } from '@/lib/jornada'
import {
  phoneDigits,
  phoneExample,
  phoneMask,
  validPhone,
  weeklyReport,
  whatsappLink,
  whatsappOpened,
  workerNotice,
} from '@/lib/whatsapp'
import { Field, Icon, Input, Select, secondary } from './ui'

const numberKey = 'encaixa-apresentacao-numero'

export function PresentationBar({
  state,
  close,
  notify,
}: {
  state: Workspace | null
  close: () => void
  notify: (message: string) => void
}) {
  const [phone, setPhone] = useState('')
  const [messageType, setMessageType] = useState('worker')
  const [invalid, setInvalid] = useState(false)

  useEffect(() => {
    try {
      setPhone(phoneDigits(sessionStorage.getItem(numberKey) ?? ''))
    } catch {}
  }, [])

  function workerMessage() {
    if (!state) return ''
    const pub = latest(state, baseWeek)
    const changes =
      pub && pub.previous.length
        ? changesBetween(pub.rows, pub.previous)
        : changesBetween(
            rowsFor(state, baseWeek, 'reorganized').rows,
            pub?.rows ?? rowsFor(state, baseWeek, 'base').rows,
          )
    const person = changes.find((p) => p.key === 'rafa') ?? changes[0]
    return person ? workerNotice(person, baseWeek, state.name) : ''
  }

  const message = messageType === 'report' ? weeklyReport : workerMessage()
  return (
    <section
      aria-label="Modo apresentação"
      className="relative z-20 shrink-0 border-t border-[#b8d9d1] bg-[#eff8f5] shadow-[0_-6px_20px_#172b4612]"
    >
      <div className="mx-auto max-w-[1650px] px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-7 lg:px-8">
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-[18px] font-extrabold text-ink">
            <Icon name="spark" size={19} className="text-teal" /> Modo apresentação
          </h2>
          <button type="button" className={`${secondary} min-h-9`} onClick={close}>
            Sair do modo apresentação
          </button>
        </div>
        <form
          className="grid items-end gap-2 sm:grid-cols-[minmax(15rem,1fr)_minmax(11rem,0.75fr)_auto]"
          onSubmit={(event) => {
            event.preventDefault()
            if (!validPhone(phone)) {
              setInvalid(true)
              event.currentTarget.querySelector('input')?.focus()
              return
            }
            const link = whatsappLink(phone, message)
            if (!link) return
            window.open(link, '_blank', 'noopener,noreferrer')
            notify(whatsappOpened)
          }}
        >
          <Field label="Enviar para o número (com DDD)">
            <Input
              type="tel"
              inputMode="tel"
              autoComplete="off"
              placeholder={phoneExample}
              className="min-h-11 font-bold"
              value={phoneMask(phone)}
              aria-invalid={invalid}
              aria-describedby={invalid ? 'presentation-phone-error' : undefined}
              onChange={(event) => {
                const value = phoneDigits(event.target.value)
                setPhone(value)
                setInvalid(false)
                try {
                  sessionStorage.setItem(numberKey, value)
                } catch {}
              }}
            />
          </Field>
          <Field label="Mensagem">
            <Select
              aria-label="Mensagem"
              className="min-h-11"
              value={messageType}
              onChange={(event) => setMessageType(event.target.value)}
            >
              <option value="worker">Aviso ao trabalhador</option>
              <option value="report">Relatório da semana</option>
            </Select>
          </Field>
          <button
            type="submit"
            disabled={!message}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#0d625a] px-4 text-base font-extrabold text-white hover:bg-[#084f49] disabled:opacity-45"
          >
            <Icon name="whatsapp" size={20} /> Enviar pelo WhatsApp
          </button>
        </form>
        {invalid && (
          <p
            id="presentation-phone-error"
            role="alert"
            className="mt-1 text-sm font-bold text-[#b42318]"
          >
            Digite o DDD e os 9 dígitos do celular.
          </p>
        )}
      </div>
    </section>
  )
}
