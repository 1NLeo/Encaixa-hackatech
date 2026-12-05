'use client'

import { useState, type FormEvent } from 'react'
import {
  changesBetween,
  dateKey,
  folgas,
  hours,
  latest,
  longDays,
  plainTime,
  reviewReasons,
  shiftTime,
  shortDate,
  total,
  type Person,
  type Shift,
} from '@/lib/jornada'
import {
  Empty,
  Field,
  Icon,
  Input,
  SectionTitle,
  Select,
  Title,
  inputClass,
  panel,
  primary,
  secondary,
  tag,
} from './ui'
import { Modal, SaveForm, WeekPicker, useWorkspace } from './workspace'

const titleCase = (v: string) => v.charAt(0).toUpperCase() + v.slice(1)
const changeText = ({
  day,
  before,
  after,
}: {
  day: number
  before: Shift | null
  after: Shift | null
}) => {
  const name = longDays[day].toLowerCase()
  if (before && after && before.start !== after.start)
    return `${name} agora começa às ${plainTime(after.start)} (antes ${plainTime(before.start)})`
  if (!after) return `${name} agora é folga`
  return `${name} tem novo turno: ${shiftTime(after)}`
}

export function Personal() {
  const { state, week } = useWorkspace()
  const [personKey, setPerson] = useState('rafa')
  const [request, setRequest] = useState(false)
  const [showChange, setShowChange] = useState(false)
  const publication = state ? latest(state, week) : undefined
  const options = state?.people ?? []
  const key = options.some((p) => p.key === personKey) ? personKey : options[0]?.key
  const person = options.find((p) => p.key === key)
  const row = publication?.rows.find((p) => p.key === key)
  const shifts = row?.shifts ?? []
  const affected = publication
    ? changesBetween(publication.rows, publication.previous).find((r) => r.key === key)
    : undefined
  const change = affected?.changes.find((c) => c.day === 5) ?? affected?.changes[0]
  const reviews = state?.reviews.filter((r) => r.person === key && r.week === week) ?? []
  const demoDay = state?.demo?.week === week ? dateKey(week, 5) : null
  const today = demoDay ?? new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })
  const nextDay = shifts.findIndex((s, i) => s && dateKey(week, i) >= today)
  const next = nextDay < 0 ? null : shifts[nextDay]
  return (
    <>
      <Title title="Minha Jornada" subtitle="Seus horários, suas folgas e o que mudou.">
        <WeekPicker />
      </Title>
      <div className={`${panel} mb-4 flex flex-wrap items-center justify-between gap-3 p-4`}>
        <p className="flex items-center gap-2 text-sm font-extrabold">
          <Icon name="user" className="text-teal" /> Visão do trabalhador
        </p>
        <Field label="Demonstrar como">
          <Select
            value={key ?? ''}
            onChange={(e) => {
              setPerson(e.target.value)
              setShowChange(false)
            }}
          >
            {options.map((p) => (
              <option key={p.key} value={p.key}>
                {p.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      {change && (
        <div
          className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-[#FFC93C] p-4 text-ink"
          role="status"
        >
          <Icon name="warning" size={22} />
          <p className="min-w-0 flex-1 text-sm font-extrabold">
            Sua escala mudou: {changeText(change)}
          </p>
          <button
            type="button"
            className={primary}
            data-presentation-primary
            onClick={() => setShowChange(true)}
          >
            Ver o que mudou <Icon name="arrow" size={15} />
          </button>
        </div>
      )}
      <div className="grid items-start gap-4 xl:grid-cols-[1fr_0.85fr]">
        <div className="min-w-0 space-y-4">
          <section className="rounded-xl border border-[#c1e5db] bg-[#e9f8f3] p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className={`${tag} bg-white text-teal`}>
                <Icon name={publication ? 'check' : 'calendar'} size={14} />
                {publication
                  ? `Escala vigente · versão ${publication.version}`
                  : 'Escala da semana'}
              </span>
              {row && (
                <button
                  type="button"
                  className={secondary}
                  data-presentation-primary={!change || undefined}
                  onClick={() => setRequest(true)}
                >
                  <Icon name="message" size={16} /> Pedir revisão
                </button>
              )}
            </div>
            <h2 className="text-[23px] leading-tight font-extrabold tracking-tight sm:text-[27px]">
              {next
                ? `Seu próximo turno: ${longDays[nextDay].toLowerCase()}, ${shortDate(week, nextDay)}, ${shiftTime(next)} · ${next.role}`
                : 'Nenhum turno futuro nesta semana'}
            </h2>
            {shifts.length > 0 && (
              <p className="mt-2 text-sm font-bold">
                Folgas: {folgas(shifts) || 'nenhuma nesta semana'}
              </p>
            )}
          </section>
          {row ? (
            <section className={`${panel} p-4 sm:p-5`}>
              <SectionTitle
                icon="calendar"
                title="Meus horários"
                subtitle={`${hours(total(shifts))} na semana`}
              />
              <ul className="mt-3 divide-y divide-line">
                {shifts.map((s, i) => (
                  <li
                    key={i}
                    className="flex flex-wrap items-start justify-between gap-1 py-2.5 text-sm"
                  >
                    <strong>
                      {longDays[i]} · {shortDate(week, i)}
                    </strong>
                    {s ? (
                      <span className="text-right font-bold">{shiftTime(s)}</span>
                    ) : (
                      <span className={`${tag} bg-canvas text-muted`}>
                        <Icon name="clock" size={13} /> Folga
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <Empty
              title="Ainda não há turnos nesta semana"
              text="Escolha outra semana no calendário ou espere a próxima publicação."
            />
          )}
        </div>
        <div className="min-w-0 space-y-4">
          {person && <Availability key={person.key} person={person} />}
          <section className={`${panel} p-4 sm:p-5`}>
            <SectionTitle
              icon="message"
              title="Meus pedidos"
              subtitle="Veja o andamento de cada solicitação."
            />
            <ul className="mt-3 divide-y divide-line">
              {reviews.map((r) => {
                const current =
                  r.status === 'pending' || r.status === 'sent'
                    ? 0
                    : r.status === 'reviewing'
                      ? 1
                      : 2
                return (
                  <li key={r.key} className="py-3">
                    <p className="text-sm font-extrabold">
                      {longDays[r.day]} {shortDate(week, r.day)} ·{' '}
                      {r.reason || 'Revisão de horário'}
                    </p>
                    <p className="mt-1 text-xs text-muted">{r.message}</p>
                    <ol aria-label="Andamento do pedido" className="mt-2 flex flex-wrap gap-1.5">
                      {['Enviado', 'Em análise', 'Respondido'].map((label, i) => (
                        <li
                          key={label}
                          aria-current={current === i ? 'step' : undefined}
                          className={`${tag} ${current === i ? 'bg-[#e4f4ed] text-[#185744] ring-1 ring-[#86b8a6]' : 'bg-canvas text-muted'}`}
                        >
                          <Icon name={i <= current ? 'check' : 'clock'} size={12} />
                          {label}
                        </li>
                      ))}
                    </ol>
                    {r.response && <p className="mt-2 text-sm font-bold">{r.response}</p>}
                  </li>
                )
              })}
              {!reviews.length && (
                <li className="text-sm text-muted">Nenhum pedido nesta semana.</li>
              )}
            </ul>
          </section>
        </div>
      </div>
      {showChange && affected && (
        <Modal
          title="O que mudou na escala"
          subtitle={`Versão ${publication?.version}`}
          close={() => setShowChange(false)}
        >
          <div className="space-y-3">
            {affected.changes.map(({ day, before, after }) => (
              <article key={day}>
                <h3 className="mb-1.5 text-xs font-extrabold">
                  {longDays[day]}, {shortDate(week, day)}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-canvas p-3">
                    <p className="text-xs font-extrabold text-muted">Antes</p>
                    <p className="mt-1 text-sm font-extrabold">{shiftTime(before)}</p>
                  </div>
                  <div className="rounded-lg bg-[#e7f5ef] p-3">
                    <p className="text-xs font-extrabold text-teal">Depois</p>
                    <p className="mt-1 text-sm font-extrabold">{shiftTime(after)}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </Modal>
      )}
      {request && row && (
        <Modal
          title="Pedir revisão"
          subtitle={`Versão ${publication?.version} · ${row.name}`}
          close={() => setRequest(false)}
        >
          <SaveForm
            op="request"
            params={{ person: row.key }}
            success="Pedido enviado. Veja o andamento em Meus pedidos."
            label="Enviar pedido"
            close={() => setRequest(false)}
          >
            <Field label="Que dia você quer revisar?">
              <Select name="day" defaultValue={nextDay < 0 ? 5 : nextDay}>
                {longDays.map((day, i) => (
                  <option value={i} key={day}>
                    {day}, {shortDate(week, i)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="O que aconteceu?">
              <Select name="reason">
                {reviewReasons.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </Select>
            </Field>
            <Field label="Conte em poucas palavras (opcional)">
              <textarea name="message" maxLength={180} rows={3} className={inputClass} />
            </Field>
          </SaveForm>
        </Modal>
      )}
    </>
  )
}

const steps = [
  {
    key: 'arrival',
    title: 'A partir de que horas você consegue chegar?',
    example: 'Por causa do ônibus, do estudo ou da família, por exemplo.',
  },
  {
    key: 'block',
    title: 'Tem algum dia ou horário em que você não pode?',
    example: 'Não posso: esse horário fica bloqueado na escala.',
  },
  {
    key: 'preference',
    title: 'Tem algum horário que você prefere?',
    example: 'Prefiro: isso ajuda a escolher, mas não bloqueia a escala.',
  },
  {
    key: 'notice',
    title: 'Com quantos dias de antecedência você precisa saber de mudanças?',
    example: 'Escolha 3, 7 ou 14 dias.',
  },
]
function Availability({ person }: { person: Person }) {
  const [step, setStep] = useState(0)
  const { mutate, busy, error } = useWorkspace()
  const info = steps[step]
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!info) return
    const f = new FormData(e.currentTarget)
    f.set('op', 'guided-availability')
    f.set('person', person.key)
    f.set('step', info.key)
    mutate(f, 'Disponibilidade salva.', () => setStep(step + 1))
  }
  return (
    <section className={`${panel} p-4 sm:p-5`}>
      <SectionTitle
        icon="clock"
        title="Quando você pode trabalhar?"
        subtitle="Responda uma pergunta por vez."
      />
      {info ? (
        <form key={info.key} onSubmit={submit} className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-teal">Pergunta {step + 1} de 4</p>
            <progress
              value={step + 1}
              max={4}
              aria-label="Progresso das perguntas"
              className="h-1.5 max-w-28 accent-teal"
            />
          </div>
          <h3 className="text-base font-extrabold">{info.title}</h3>
          <p className="text-xs text-muted">{info.example}</p>
          {info.key === 'notice' ? (
            <fieldset className="flex flex-wrap gap-2">
              <legend className="mb-2 text-xs font-extrabold">Antecedência</legend>
              {[3, 7, 14].map((n) => (
                <label
                  key={n}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line px-3 text-sm font-bold"
                >
                  <input
                    name="notice"
                    type="radio"
                    value={n}
                    defaultChecked={n === (person.noticeDays ?? 7)}
                    required
                  />
                  {n} dias
                </label>
              ))}
            </fieldset>
          ) : (
            <div className="space-y-2">
              <Field label="Dia">
                <Select name="day" defaultValue={info.key === 'arrival' ? '5' : '6'}>
                  {longDays.map((day, i) => (
                    <option key={day} value={i}>
                      {day}
                    </option>
                  ))}
                </Select>
              </Field>
              {info.key === 'arrival' ? (
                <Field label="Horário em que você pode chegar">
                  <Input
                    name="end"
                    type="time"
                    defaultValue={
                      person.windows.find(
                        (w) => w.kind === 'unavailable' && w.start === '00:00' && w.day === 5,
                      )?.end ?? '10:00'
                    }
                    required
                  />
                </Field>
              ) : (
                <div className="grid grid-cols-2 gap-2 max-[430px]:grid-cols-1">
                  <Field label="De">
                    <Input
                      name="start"
                      type="time"
                      defaultValue={info.key === 'block' ? '08:00' : '14:00'}
                      required
                    />
                  </Field>
                  <Field label="Até">
                    <Input
                      name="end"
                      type="time"
                      defaultValue={info.key === 'block' ? '12:00' : '18:00'}
                      required
                    />
                  </Field>
                </div>
              )}
            </div>
          )}
          {error && <p className="text-xs font-bold text-[#B42318]">{error}</p>}
          <div className="flex flex-wrap gap-2 max-[430px]:grid max-[430px]:grid-cols-1">
            <button type="submit" className={`${primary} min-h-11`} disabled={busy}>
              {step === 3 ? 'Salvar respostas' : 'Salvar e continuar'}{' '}
              <Icon name="arrow" size={15} />
            </button>
            <button
              type="button"
              disabled={busy}
              className={`${secondary} min-h-11`}
              onClick={() => setStep(step + 1)}
            >
              Pular
            </button>
            {step > 0 && (
              <button
                type="button"
                disabled={busy}
                className={`${secondary} min-h-11`}
                onClick={() => setStep(step - 1)}
              >
                Voltar
              </button>
            )}
          </div>
        </form>
      ) : (
        <div className="mt-4 rounded-xl bg-[#e9f8f3] p-3">
          <p className="flex items-center gap-2 font-extrabold text-teal">
            <Icon name="check" /> Tudo pronto
          </p>
          <p className="mt-1 text-xs text-muted">As respostas salvas já aparecem na equipe.</p>
          <button type="button" className={`${secondary} mt-3 min-h-11`} onClick={() => setStep(0)}>
            Revisar respostas
          </button>
        </div>
      )}
      <p className="mt-4 border-t border-line pt-3 text-xs font-semibold text-muted">
        Você não precisa explicar o motivo nem enviar laudo.
      </p>
    </section>
  )
}
