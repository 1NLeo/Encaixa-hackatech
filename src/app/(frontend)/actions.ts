'use server'

import { randomBytes, randomUUID } from 'node:crypto'
import { cookies } from 'next/headers'
import { getPayloadClient } from '@/lib/payload'
import { phoneDigits, validPhone, workerNotice } from '@/lib/whatsapp'
import { getWhatsAppDemoConfig, sendWhatsAppDemoMessage } from '@/lib/whatsapp-cloud'
import {
  changesBetween,
  demoScope,
  latest,
  longDays,
  makeShift,
  metrics,
  moveStart,
  plainTime,
  reviewReasons,
  rowError,
  rowsFor,
  sameShift,
  scenarios,
  validTime,
  validWeek,
  type Demand,
  type Person,
  type Scenario,
  type Shift,
  type Window,
  type Workspace,
} from '@/lib/jornada'

const collection = 'jornada-workspaces' as const
const cookieName = 'encaixa_demo_apresentacao'
const keyPattern = /^[a-f0-9]{64}$/
type Result = { ok: true; state: Workspace; revision: number } | { ok: false; error: string }
class InputError extends Error {}
function check(value: unknown, message: string): asserts value {
  if (!value) throw new InputError(message)
}

async function readScope(payload: Awaited<ReturnType<typeof getPayloadClient>>, key: string) {
  return (
    await payload.find({
      collection,
      overrideAccess: false,
      context: { jornadaScope: key },
      limit: 1,
      depth: 0,
    })
  ).docs[0]
}
async function read() {
  const jar = await cookies()
  const cookie = jar.get(cookieName)?.value
  const scope = cookie && keyPattern.test(cookie) ? cookie : undefined
  const payload = await getPayloadClient()
  const own = scope ? await readScope(payload, scope) : undefined
  const doc = own ?? (await readScope(payload, demoScope))
  check(doc, 'A unidade de demonstração ainda não está configurada.')
  return {
    jar,
    payload,
    scope,
    own,
    state: doc.state as unknown as Workspace,
    revision: doc.revision,
  }
}

export async function getDemoWorkspace(): Promise<Result> {
  try {
    const doc = await readScope(await getPayloadClient(), demoScope)
    check(doc, 'Dados de demonstração indisponíveis. Tente recarregar.')
    return { ok: true, state: doc.state as unknown as Workspace, revision: doc.revision }
  } catch (e) {
    return failure(e)
  }
}
export async function resetDemoWorkspace(): Promise<Result> {
  const result = await getDemoWorkspace()
  if (result.ok) (await cookies()).delete(cookieName)
  return result
}

function failure(e: unknown): Result {
  if (e instanceof InputError) return { ok: false, error: e.message }
  console.error(
    'Encaixa: falha ao acessar dados da demonstração.',
    e instanceof Error ? e.name : typeof e,
  )
  return { ok: false, error: 'Não foi possível acessar os dados. Tente novamente.' }
}

export async function getWorkspace(): Promise<Result> {
  try {
    const { state, revision } = await read()
    return { ok: true, state, revision }
  } catch (e) {
    return failure(e)
  }
}

export async function sendPublishedWhatsAppDemo(week: string, version: number, personKey: string) {
  const config = getWhatsAppDemoConfig()
  if (!config) return { ok: false, error: 'O envio de teste ainda não foi configurado.' } as const

  try {
    check(validWeek(week) && Number.isSafeInteger(version) && version > 0, 'Escolha uma escala publicada.')
    check(typeof personKey === 'string' && personKey.length <= 80, 'Selecione uma pessoa para avisar.')
    const { own, state } = await read()
    const publication = own ? latest(state, week) : undefined
    check(publication?.version === version, 'Abra a versão vigente da escala antes de enviar.')

    const person = changesBetween(publication.rows, publication.previous).find((row) => row.key === personKey)
    check(person, 'Essa pessoa não tem turnos novos ou alterados nesta versão.')

    return await sendWhatsAppDemoMessage(config, workerNotice(person, week, state.name))
  } catch (e) {
    if (e instanceof InputError) return { ok: false, error: e.message } as const
    return { ok: false, error: 'Não foi possível consultar a versão publicada para enviar o aviso.' } as const
  }
}

function text(form: FormData, key: string, max = 130) {
  const value = form.get(key)
  check(
    value === null || (typeof value === 'string' && value.length <= max),
    'Há um campo inválido ou longo demais.',
  )
  return (value ?? '').trim()
}
function number(form: FormData, key: string, min: number, max: number) {
  const value = text(form, key, 16)
  const n = Number(value)
  check(value && Number.isFinite(n) && n >= min && n <= max, `Valor inválido no campo ${key}.`)
  return n
}
function dayNumber(form: FormData, key = 'day') {
  const day = number(form, key, 0, 6)
  check(Number.isInteger(day), 'Escolha um dia válido.')
  return day
}
function time(form: FormData, key: string) {
  const value = text(form, key, 5)
  check(validTime(value), 'Informe um horário válido.')
  return value
}
function personRecord(unit: Workspace, form: FormData, previous?: Person): Person {
  const name = text(form, 'name', 60)
  const role = text(form, 'role', 32)
  const h = number(form, 'hours', 1, unit.demo?.dailyLimit ? unit.demo.dailyLimit * 5 : 42)
  check(
    name.length > 1 && unit.roles.includes(role) && Number.isInteger(h),
    'Preencha nome, função e jornada válidos.',
  )
  const monthly = text(form, 'monthly') ? number(form, 'monthly', 0, 100000) : null
  const hourly = text(form, 'hourly') ? number(form, 'hourly', 0, 1000) : undefined
  const charges = text(form, 'charges') ? number(form, 'charges', 0, 300) : 0
  const extras = text(form, 'extras') ? number(form, 'extras', 0, 20000) : 0
  const whatsapp = phoneDigits(text(form, 'whatsapp', 24))
  check(
    !whatsapp || validPhone(whatsapp),
    'WhatsApp inválido: use DDD + 9 + 8 dígitos, por exemplo (61) 99999-9999, ou deixe em branco.',
  )
  const skills = [
    ...new Set([
      role,
      ...form
        .getAll('skills')
        .filter((s): s is string => typeof s === 'string' && unit.roles.includes(s)),
    ]),
  ]
  let base =
    previous?.base ??
    Array.from({ length: 7 }, (_, i) =>
      (unit.demo ? i >= 1 && i <= 5 : i < 5)
        ? makeShift(role, Number(unit.open.slice(0, 2)), h)
        : null,
    )
  if (
    previous &&
    (h !== previous.hours ||
      role !== previous.role ||
      previous.base.some((s) => s && !skills.includes(s.role)))
  )
    base = base.map((s) =>
      s
        ? h !== previous.hours
          ? makeShift(role, Number(s.start.slice(0, 2)), h)
          : { ...s, role: skills.includes(s.role) ? s.role : role }
        : null,
    )
  return {
    key: previous?.key ?? randomUUID(),
    name,
    role,
    skills,
    hours: h,
    monthly,
    ...(hourly !== undefined && { hourly }),
    charges,
    extras,
    color: previous?.color ?? unit.people.length % 6,
    windows: previous?.windows ?? [],
    noticeDays: previous?.noticeDays,
    ...(whatsapp && { whatsapp }),
    base,
  }
}
function setEdits(
  unit: Workspace,
  week: string,
  mode: Scenario,
  key: string,
  shifts: (Shift | null)[],
) {
  const withoutOld = (unit.edits[week]?.[mode] ?? []).filter((e) => e.person !== key)
  unit.edits[week] = {
    ...unit.edits[week],
    [mode]: [...withoutOld, ...shifts.map((shift, day) => ({ person: key, day, shift }))],
  }
}

function apply(unit: Workspace, form: FormData) {
  const op = text(form, 'op')
  const key = text(form, 'person')
  const week = text(form, 'week')
  const mode = text(form, 'scenario') as Scenario
  check(validWeek(week) && scenarios.includes(mode), 'Semana ou cenário inválido.')
  const person = unit.people.find((p) => p.key === key)
  switch (op) {
    case 'person': {
      check(
        key ? person : unit.people.length < 40,
        'Pessoa não encontrada ou limite da demonstração atingido.',
      )
      const updated = personRecord(unit, form, person)
      unit.people = person
        ? unit.people.map((p) => (p.key === key ? updated : p))
        : [...unit.people, updated]
      break
    }
    case 'remove':
      check(person, 'Pessoa não encontrada.')
      unit.people = unit.people.filter((p) => p.key !== key)
      for (const w of Object.values(unit.edits))
        for (const s of scenarios) if (w[s]) w[s] = w[s].filter((e) => e.person !== key)
      unit.reviews = unit.reviews.map((r) =>
        r.person === key && ['pending', 'sent', 'reviewing'].includes(r.status)
          ? { ...r, status: 'declined', response: 'Cadastro removido da equipe ativa.' }
          : r,
      )
      break
    case 'window': {
      check(person, 'Pessoa não encontrada.')
      const kind = text(form, 'kind')
      if (kind === 'remove') {
        const index = number(form, 'index', 0, person.windows.length - 1)
        check(Number.isInteger(index), 'Registro não encontrado.')
        person.windows.splice(index, 1)
        break
      }
      check(
        kind === 'preference' || kind === 'unavailable' || kind === 'agreed',
        'Tipo de registro inválido.',
      )
      const day = dayNumber(form),
        start = time(form, 'start'),
        end = time(form, 'end')
      const from = text(form, 'from', 10),
        until = text(form, 'until', 10)
      const validDate = (s: string) =>
        /^\d{4}-\d\d-\d\d$/.test(s) &&
        Number.isFinite(Date.parse(s)) &&
        new Date(s).toISOString().slice(0, 10) === s
      check(
        start < end &&
          (!from || validDate(from)) &&
          (!until || validDate(until)) &&
          (!from || !until || from <= until) &&
          person.windows.length < 12,
        'Revise a janela e a vigência.',
      )
      const label = text(form, 'label', 90) || `${start}–${end}`
      const window: Window = {
        kind,
        day,
        start,
        end,
        label,
        ...(from && { from }),
        ...(until && { until }),
      }
      person.windows.push(window)
      break
    }
    case 'guided-availability': {
      check(person, 'Escolha um profissional antes de salvar.')
      const step = text(form, 'step')
      if (step === 'notice') {
        const days = number(form, 'notice', 3, 14)
        check([3, 7, 14].includes(days), 'Escolha 3, 7 ou 14 dias.')
        person.noticeDays = days
        break
      }
      check(
        step === 'arrival' || step === 'block' || step === 'preference',
        'Escolha uma opção da disponibilidade.',
      )
      const day = dayNumber(form)
      const start = step === 'arrival' ? '00:00' : time(form, 'start')
      const end = time(form, 'end')
      const windows = person.windows.filter(
        (w) =>
          !(
            w.day === day &&
            (w.origin === step ||
              (step === 'arrival' &&
                w.kind === 'unavailable' &&
                w.start === '00:00' &&
                w.label.startsWith('Não pode antes')))
          ),
      )
      check(
        start < end && windows.length < 12,
        'Escolha um horário final depois do início e mantenha até 12 registros.',
      )
      person.windows = [
        ...windows,
        {
          origin: step,
          kind: step === 'preference' ? 'preference' : 'unavailable',
          day,
          start,
          end,
          label:
            step === 'arrival'
              ? `Não pode antes das ${plainTime(end)} · ${longDays[day].toLowerCase()}`
              : `${longDays[day]} · ${plainTime(start)} às ${plainTime(end)}`,
        },
      ]
      break
    }
    case 'shifts': {
      const row = rowsFor(unit, week, mode).rows.find((p) => p.key === key)
      check(row, 'Pessoa não encontrada no cenário.')
      const shifts = Array.from({ length: 7 }, (_, d): Shift | null =>
        !form.has(`work${d}`)
          ? null
          : {
              start: time(form, `start${d}`),
              end: time(form, `end${d}`),
              pause: time(form, `pause${d}`),
              breakMinutes: number(form, `break${d}`, 0, unit.demo ? 300 : 120),
              role: text(form, `role${d}`, 32),
            },
      )
      const invalid = rowError(row, shifts, week, unit)
      check(!invalid, invalid ?? '')
      setEdits(unit, week, mode, key, shifts)
      break
    }
    case 'reference':
      for (const row of rowsFor(unit, week, 'base').rows) {
        const p = unit.people.find((p) => p.key === row.key)
        if (p) p.base = row.shifts
      }
      break
    case 'settings': {
      const name = text(form, 'name', 70)
      const roles = [
        ...new Set(
          text(form, 'roles', 350)
            .split(',')
            .map((r) => r.trim())
            .filter(Boolean),
        ),
      ]
      const open = time(form, 'open'),
        close = time(form, 'close')
      const hireRole = text(form, 'hireRole', 32)
      check(
        name &&
          open < close &&
          roles.length &&
          roles.length <= 12 &&
          roles.every((r) => r.length <= 32) &&
          roles.includes(hireRole),
        'Revise os dados de funcionamento e funções.',
      )
      check(
        unit.people.every((p) => p.skills.every((r) => roles.includes(r))) &&
          unit.demands.every((d) => roles.includes(d.role) && d.start >= open && d.end <= close),
        'Há funções ou faixas em uso fora da configuração proposta.',
      )
      unit.name = name
      unit.roles = roles
      unit.open = open
      unit.close = close
      unit.hireRole = hireRole
      unit.hirePay = text(form, 'hirePay') ? number(form, 'hirePay', 0, 100000) : null
      unit.budget = text(form, 'budget') ? number(form, 'budget', 0, 100000) : null
      break
    }
    case 'demand': {
      const remove = text(form, 'remove')
      if (remove) {
        const i = Number(remove)
        check(Number.isInteger(i) && unit.demands[i], 'Faixa não encontrada.')
        unit.demands.splice(i, 1)
        break
      }
      const day = dayNumber(form),
        start = time(form, 'start'),
        end = time(form, 'end'),
        role = text(form, 'role', 32)
      const min = number(form, 'min', 0, 30),
        goal = number(form, 'goal', 0, 30)
      check(
        Number.isInteger(min) &&
          Number.isInteger(goal) &&
          min <= goal &&
          unit.roles.includes(role) &&
          start < end &&
          start >= unit.open &&
          end <= unit.close &&
          unit.demands.length < 45,
        'Verifique a faixa, o funcionamento e a relação entre mínimo e meta.',
      )
      const overlaps = unit.demands.findIndex(
        (d) => d.role === role && d.day === day && d.start < end && d.end > start,
      )
      const d: Demand = { day, start, end, role, min, goal }
      if (overlaps >= 0) {
        const existing = unit.demands[overlaps]
        check(
          existing.start === start && existing.end === end,
          'Já existe uma faixa sobreposta para essa função.',
        )
        unit.demands[overlaps] = d
      } else unit.demands.push(d)
      break
    }
    case 'request': {
      const pub = latest(unit, week)
      const day = dayNumber(form)
      const message = text(form, 'message', 360)
      const reason = text(form, 'reason')
      check(
        person &&
          pub &&
          pub.rows.some((r) => r.key === key) &&
          reviewReasons.includes(reason) &&
          unit.reviews.length < 120,
        'Selecione um turno publicado e descreva o pedido.',
      )
      unit.reviews.unshift({
        key: randomUUID(),
        person: key,
        name: person.name,
        week,
        day,
        message: message || reason,
        reason,
        status: 'sent',
        version: pub.version,
      })
      break
    }
    case 'resolve': {
      const rev = unit.reviews.find(
        (r) =>
          r.key === text(form, 'review') &&
          ['pending', 'sent', 'reviewing'].includes(r.status) &&
          r.week === week,
      )
      const resolution = text(form, 'resolution')
      check(
        rev &&
          (resolution === 'approved' || resolution === 'answered' || resolution === 'reviewing'),
        'O pedido já foi analisado ou não existe.',
      )
      if (resolution === 'reviewing') {
        rev.status = resolution
        break
      }
      const answer = text(form, 'response', 280)
      if (resolution === 'answered')
        check(answer.length > 1, 'Escreva uma resposta curta antes de enviar.')
      if (resolution === 'approved' && rev.start) {
        const row = rowsFor(unit, week, mode).rows.find((r) => r.key === rev.person)
        const shift = row?.shifts[rev.day]
        check(row && shift, 'O pedido precisa de um turno ativo no cenário selecionado.')
        const shifts = [...row.shifts]
        shifts[rev.day] = moveStart(shift, rev.start)
        const invalid = rowError(row, shifts, week, unit)
        check(!invalid, invalid ?? '')
        setEdits(unit, week, mode, row.key, shifts)
      }
      rev.status = resolution
      rev.response =
        answer ||
        (resolution === 'approved'
          ? rev.start
            ? 'Ajuste aplicado ao rascunho. A escala vigente só muda após a publicação.'
            : 'Pedido aceito pela gestão.'
          : 'A escala vigente foi mantida.')
      break
    }
    case 'publish': {
      const calc = metrics(unit, week, mode)
      check(calc.rows.length, 'Adicione profissionais na tela Equipe antes de publicar.')
      for (const row of calc.rows) {
        const invalid = rowError(row, row.shifts, week, unit, true)
        check(!invalid, invalid ?? '')
      }
      const prev = latest(unit, week)
      const rows = calc.rows.map(({ key, name, shifts }) => ({ key, name, shifts }))
      check(
        !prev ||
          prev.rows.length !== rows.length ||
          rows.some((r) => {
            const old = prev.rows.find((p) => p.key === r.key)
            return (
              !old || old.name !== r.name || r.shifts.some((s, d) => !sameShift(s, old.shifts[d]))
            )
          }),
        'Esta grade já está publicada sem alterações.',
      )
      check(unit.publications.length < 60, 'Limite de publicações da demonstração atingido.')
      unit.publications.unshift({
        version: (prev?.version ?? 0) + 1,
        week,
        scenario: mode,
        at: new Date().toISOString(),
        by: unit.demo?.manager ?? 'Lorete',
        rows,
        previous: prev?.rows ?? [],
      })
      break
    }
    default:
      throw new InputError('Operação desconhecida.')
  }
}

export async function saveWorkspace(form: FormData): Promise<Result> {
  try {
    const current = await read()
    check(
      number(form, 'revision', 0, 10000) === current.revision,
      'O rascunho mudou em outra janela. Atualize a página antes de salvar.',
    )
    const state = structuredClone(current.state)
    apply(state, form)
    const scope = current.scope ?? randomBytes(32).toString('hex')
    const revision = current.revision + 1
    const data = { label: state.name, revision, state: JSON.parse(JSON.stringify(state)) }
    const options = {
      collection,
      overrideAccess: false,
      context: { jornadaScope: scope },
      depth: 0,
    } as const
    if (current.own) {
      const result = await current.payload.update({
        ...options,
        where: { id: { equals: current.own.id }, revision: { equals: current.revision } },
        data,
      })
      check(
        result.docs.length === 1,
        'Não foi possível salvar: o rascunho mudou. Atualize a página.',
      )
    } else {
      await current.payload.create({ ...options, data: { ...data, scope } })
      current.jar.set(cookieName, scope, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      })
    }
    return { ok: true, state, revision }
  } catch (e) {
    return failure(e)
  }
}
