export const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
export const longDays = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']
export const scenarios = ['base', 'reorganized', 'hire'] as const
export type Scenario = (typeof scenarios)[number]
export const scenarioLabels: Record<Scenario, string> = {
  base: '5×2 bruto',
  reorganized: '5×2 reorganizado',
  hire: '5×2 com contratação',
}
export const baseWeek = '2026-12-14'
export const demoScope = 'hacktech-demo-2026-apresentacao'
export type Shift = {
  start: string
  end: string
  pause: string
  breakMinutes: number
  role: string
}
export type Window = {
  kind: 'preference' | 'unavailable' | 'agreed'
  day: number
  start: string
  end: string
  label: string
  from?: string
  until?: string
  origin?: 'arrival' | 'block' | 'preference'
}
export type Person = {
  key: string
  name: string
  role: string
  skills: string[]
  hours: number
  hourly?: number
  noticeDays?: number
  /** WhatsApp com DDD, 11 dígitos, sem 55. Usado só para avisar mudanças na escala. */
  whatsapp?: string
  monthly: number | null
  charges: number
  extras: number
  color: number
  windows: Window[]
  base: (Shift | null)[]
}
export type Demand = {
  day: number
  start: string
  end: string
  role: string
  min: number
  goal: number
}
export type Override = { person: string; day: number; shift: Shift | null }
export type Review = {
  key: string
  person: string
  name: string
  week: string
  day: number
  message: string
  start?: string
  reason?: string
  status: 'pending' | 'sent' | 'reviewing' | 'approved' | 'declined' | 'answered'
  response?: string
  version?: number
}
export type Published = {
  version: number
  week: string
  scenario: Scenario
  at: string
  by: string
  rows: Pick<Row, 'key' | 'name' | 'shifts'>[]
  previous: Pick<Row, 'key' | 'name' | 'shifts'>[]
}
export type Workspace = {
  name: string
  roles: string[]
  people: Person[]
  demands: Demand[]
  budget: number | null
  open: string
  close: string
  hirePay: number | null
  hireRole: string
  edits: Record<string, Partial<Record<Scenario, Override[]>>>
  reviews: Review[]
  publications: Published[]
  demo?: {
    week: string
    manager: string
    dailyLimit?: number
    reorganizedExtra: number
    hire: Person
    changes: Override[]
  }
}
export type Row = Person & {
  shifts: (Shift | null)[]
  planned: (Shift | null)[]
  simulated?: boolean
}
export type Exception = {
  type: 'absence' | 'peak' | 'holiday'
  day: number
  person?: string
  extra?: number
}
export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
export const validTime = (value: unknown): value is string =>
  typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
export const clock = (n: number) =>
  `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
export const money = (n: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n)
export const hours = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + 'h'
export const span = (s: Shift | null) => (s ? `${s.start}–${s.end}` : 'Folga')
export const effort = (s: Shift | null) =>
  s ? minutes(s.end) - minutes(s.start) - s.breakMinutes : 0
export const total = (s: (Shift | null)[]) => s.reduce((n, shift) => n + effort(shift), 0) / 60
export const cost = (
  person: Pick<Person, 'monthly' | 'charges' | 'extras' | 'hourly' | 'hours'>,
) =>
  person.monthly === null && person.hourly == null
    ? null
    : Math.round(
        ((person.hourly != null
          ? person.hours * person.hourly
          : ((person.monthly ?? 0) * 12) / 52) *
          (1 + person.charges / 100) +
          person.extras) *
          100,
      ) / 100
export const moneyShort = (n: number) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: Number.isInteger(n) ? 0 : 2,
  }).format(n)
export const plainTime = (s: string) =>
  `${Number(s.slice(0, 2))}h${s.slice(3) === '00' ? '' : s.slice(3)}`
export function shiftTime(shift: Shift | null) {
  if (!shift) return 'Folga'
  const { start, end, pause, breakMinutes } = shift
  const range = (from: string, to: string) => `${plainTime(from)} às ${plainTime(to)}`
  if (!breakMinutes) return range(start, end)
  const resume = clock(minutes(pause) + breakMinutes)
  return [start < pause ? range(start, pause) : '', resume < end ? range(resume, end) : '']
    .filter(Boolean)
    .join(' e ')
}
export const shortDate = (week: string, day: number) =>
  dateKey(week, day).slice(5).split('-').reverse().join('/')
export const shortWeek = (week: string) =>
  `${dateAt(week).getUTCMonth() === dateAt(week, 6).getUTCMonth() ? shortDate(week, 0).slice(0, 2) : shortDate(week, 0)} a ${shortDate(week, 6)}`
export const reviewReasons = ['Horário errado', 'Não consigo chegar', 'Outro']
export const labelList = (items: string[]) => new Intl.ListFormat('pt-BR').format(items)
export const folgas = (shifts: (Shift | null)[]) =>
  labelList(longDays.filter((_, i) => !shifts[i]).map((d) => d.toLowerCase()))
export const initials = (name: string) =>
  (name.trim().includes(' ')
    ? name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((n) => n[0])
        .join('')
    : name.trim().slice(0, 2)
  ).toUpperCase()
export const dateAt = (week: string, day = 0) =>
  new Date(new Date(week + 'T12:00:00Z').getTime() + day * 86400000)
export const dateKey = (week: string, day = 0) => dateAt(week, day).toISOString().slice(0, 10)
export const prettyDate = (d: Date) =>
  d
    .toLocaleDateString('pt-BR', { timeZone: 'UTC', day: '2-digit', month: 'short' })
    .replace('.', '')
export const weekLabel = (week: string) =>
  `${prettyDate(dateAt(week))} – ${prettyDate(dateAt(week, 6))}, ${dateAt(week, 6).getUTCFullYear()}`
export const validWeek = (s: unknown): s is string =>
  typeof s === 'string' &&
  /^20\d\d-\d\d-\d\d$/.test(s) &&
  Number.isFinite(dateAt(s).getTime()) &&
  dateKey(s) === s &&
  dateAt(s).getUTCDay() === 1
export const sameShift = (a: Shift | null, b: Shift | null) =>
  a === b ||
  (!!a &&
    !!b &&
    a.start === b.start &&
    a.end === b.end &&
    a.pause === b.pause &&
    a.breakMinutes === b.breakMinutes &&
    a.role === b.role)
export const activeWindow = (w: Window, week: string) =>
  (!w.from || dateKey(week, w.day) >= w.from) && (!w.until || dateKey(week, w.day) <= w.until)

export function makeShift(role: string, hour: number, weekly: number): Shift {
  return {
    role,
    start: clock(hour * 60),
    end: clock(hour * 60 + 60 + weekly * 12),
    pause: clock(hour * 60 + 240),
    breakMinutes: 60,
  }
}
export function moveStart(s: Shift, start: string): Shift {
  const delta = minutes(start) - minutes(s.start)
  return { ...s, start, end: clock(minutes(s.end) + delta), pause: clock(minutes(s.pause) + delta) }
}
export function worksAt(s: Shift | null, t: number) {
  return (
    !!s &&
    minutes(s.start) <= t &&
    t < minutes(s.end) &&
    (!s.breakMinutes || t < minutes(s.pause) || t >= minutes(s.pause) + s.breakMinutes)
  )
}
export function shiftError(
  p: Person,
  s: Shift,
  day: number,
  week: string,
  unit: Pick<Workspace, 'open' | 'close' | 'demo'>,
) {
  if (!p.skills.includes(s.role)) return 'Função sem habilitação para este profissional.'
  if (
    ![s.start, s.end, s.pause].every(validTime) ||
    !Number.isInteger(s.breakMinutes) ||
    s.breakMinutes < 0 ||
    s.breakMinutes > (unit.demo ? 300 : 120)
  )
    return 'Informe horários e intervalo válidos.'
  if (s.start >= s.end || s.start < unit.open || s.end > unit.close)
    return `O turno deve estar entre ${unit.open} e ${unit.close}.`
  if (unit.demo && day === 0) return 'A unidade está fechada na segunda. Escolha outro dia.'
  if (s.breakMinutes && (s.pause < s.start || minutes(s.pause) + s.breakMinutes > minutes(s.end)))
    return 'O intervalo deve ficar dentro do turno.'
  if (unit.demo?.dailyLimit && effort(s) > unit.demo.dailyLimit * 60)
    return `O turno pode ter no máximo ${unit.demo.dailyLimit}h de trabalho no dia.`
  if (
    effort(s) <= 0 ||
    effort(s) > 600 ||
    (effort(s) > 360 && s.breakMinutes < 60) ||
    (effort(s) > 240 && s.breakMinutes < 15)
  )
    return 'Revise a duração do turno e o intervalo mínimo.'
  if (
    p.windows.some(
      (w) =>
        w.kind !== 'preference' &&
        w.day === day &&
        activeWindow(w, week) &&
        s.start < w.end &&
        s.end > w.start,
    )
  )
    return 'O turno coincide com uma indisponibilidade ou ajuste acordado.'
  return null
}
export function rowError(
  p: Person,
  shifts: (Shift | null)[],
  week: string,
  unit: Workspace,
  strict = false,
) {
  for (let i = 0; i < 7; i++) {
    const s = shifts[i]
    if (!s) continue
    const conflict = shiftError(p, s, i, week, unit)
    if (conflict) return `${longDays[i]}: ${conflict}`
    const prev = i ? shifts[i - 1] : null
    if (prev && 1440 - minutes(prev.end) + minutes(s.start) < 660)
      return `${longDays[i]}: mantenha 11h entre jornadas.`
  }
  const workDays = shifts.filter(Boolean).length
  if (workDays > 5 || total(shifts) > p.hours)
    return `O limite é de 5 dias e ${p.hours}h por semana.`
  if (strict && workDays !== 5 && p.key !== 'simulated-hire')
    return `Organize 5 dias de trabalho e 2 de folga para ${p.name}.`
  return null
}

export function coverage(rows: Row[], demand: Demand[]) {
  // Split exactly at shift and break boundaries rather than rounding headcount by the hour.
  return demand.map((d) => {
    const a = minutes(d.start),
      b = minutes(d.end)
    const shifts = rows
      .map((r) => r.shifts[d.day])
      .filter((s): s is Shift => !!s && s.role === d.role)
    const boundaries = [
      ...new Set([
        a,
        b,
        ...shifts
          .flatMap((s) => [
            minutes(s.start),
            minutes(s.end),
            minutes(s.pause),
            minutes(s.pause) + s.breakMinutes,
          ])
          .filter((t) => t > a && t < b),
      ]),
    ].sort((x, y) => x - y)
    const segments = boundaries.slice(0, -1).map((t, i) => ({
      start: t,
      end: boundaries[i + 1],
      count: shifts.filter((s) => worksAt(s, t)).length,
    }))
    return {
      ...d,
      segments,
      floor: Math.min(...segments.map((s) => s.count)),
      minimum: segments.reduce(
        (n, s) => n + (Math.max(0, d.min - s.count) * (s.end - s.start)) / 60,
        0,
      ),
      target: segments.reduce(
        (n, s) => n + (Math.max(0, d.goal - s.count) * (s.end - s.start)) / 60,
        0,
      ),
    }
  })
}
const score = (rows: Row[], demands: Demand[]) =>
  coverage(rows, demands).reduce((n, s) => n + s.minimum * 100 + s.target, 0)
const fitsPreference = (p: Row, w: Window) => {
  const s = p.shifts[w.day]
  return (
    !!s &&
    s.start <= w.start &&
    s.end >= w.end &&
    (!s.breakMinutes ||
      minutes(w.end) <= minutes(s.pause) ||
      minutes(w.start) >= minutes(s.pause) + s.breakMinutes)
  )
}
function reorganize(rows: Row[], unit: Workspace, week: string) {
  let current = score(rows, unit.demands)
  for (let pass = 0; pass < 12 && current > 0; pass++) {
    let best: { row: Row; shifts: Row['shifts']; points: number; preferences: number } | undefined
    const gaps = coverage(rows, unit.demands).filter((c) => c.target > 0)
    for (const d of gaps)
      for (const r of rows.filter((r) => r.skills.includes(d.role))) {
        const candidates = r.shifts[d.day] ? [d.day] : r.shifts.flatMap((s, i) => (s ? [i] : []))
        for (const from of candidates) {
          const old = r.shifts[from]!
          for (const start of [
            ...new Set([
              old.start,
              d.start,
              clock(Math.max(minutes(unit.open), minutes(d.start) - 120)),
            ]),
          ]) {
            const shifts = [...r.shifts]
            shifts[from] = null
            shifts[d.day] = { ...moveStart(old, start), role: d.role }
            if (rowError(r, shifts, week, unit)) continue
            const candidate = { ...r, shifts }
            const points = score(
              rows.map((row) => (row === r ? candidate : row)),
              unit.demands,
            )
            const prefs = r.windows.filter((w) => w.kind === 'preference' && activeWindow(w, week))
            const preferences =
              prefs.filter((w) => fitsPreference(candidate, w)).length -
              prefs.filter((w) => fitsPreference(r, w)).length
            if (
              points < current &&
              (!best ||
                points < best.points ||
                (points === best.points && preferences > best.preferences))
            )
              best = { row: r, shifts, points, preferences }
          }
        }
      }
    if (!best) break
    best.row.shifts = best.shifts
    current = best.points
  }
}
export function rowsFor(unit: Workspace, week: string, scenario: Scenario, exception?: Exception) {
  const rows: Row[] = unit.people.map((p) => ({
    ...p,
    planned: [...p.base],
    shifts: p.base.map((s, d) => (s && !shiftError(p, s, d, week, unit) ? s : null)),
  }))
  const apply = (edits: Override[]) => {
    for (const e of edits) {
      const r = rows.find((r) => r.key === e.person)
      if (r) r.shifts[e.day] = e.shift && shiftError(r, e.shift, e.day, week, unit) ? null : e.shift
    }
  }
  const demo = unit.demo?.week === week ? unit.demo : null
  apply(unit.edits[week]?.base ?? [])
  if (scenario === 'reorganized') {
    if (demo) apply(demo.changes)
    else reorganize(rows, unit, week)
  }
  if (scenario === 'hire' && demo) {
    const hire = demo.hire
    rows.push({
      ...hire,
      simulated: true,
      planned: hire.base,
      shifts: hire.base.map((s, d) => (s && !shiftError(hire, s, d, week, unit) ? s : null)),
    })
  } else if (scenario === 'hire') {
    const gap = coverage(rows, unit.demands).find((d) => d.minimum > 0 && d.role === unit.hireRole)
    const day = gap?.day ?? 5
    const shift = makeShift(
      unit.hireRole,
      gap ? Math.max(0, Math.floor(minutes(gap.start) / 60) - 2) : 10,
      40,
    )
    const off = [0, 6].filter((d) => d !== day)
    while (off.length < 2) off.push(1)
    const base = days.map((_, d) => (off.includes(d) ? null : shift))
    const hire: Row = {
      key: 'simulated-hire',
      name: 'Contratação simulada',
      role: unit.hireRole,
      skills: [unit.hireRole],
      hours: 40,
      monthly: unit.hirePay,
      charges: 0,
      extras: 0,
      color: 4,
      windows: [],
      base,
      planned: base,
      shifts: [...base],
      simulated: true,
    }
    hire.shifts = hire.shifts.map((s, d) => (s && !shiftError(hire, s, d, week, unit) ? s : null))
    rows.push(hire)
  }
  if (scenario !== 'base') apply(unit.edits[week]?.[scenario] ?? [])
  rows.forEach((r) => {
    r.planned = [...r.shifts]
  })
  if (exception?.type === 'absence') {
    const r = rows.find((r) => r.key === exception.person)
    if (r) r.shifts[exception.day] = null
  }
  const demand =
    exception?.type === 'peak'
      ? unit.demands.map((d) =>
          d.day === exception.day
            ? { ...d, min: d.min + (exception.extra ?? 1), goal: d.goal + (exception.extra ?? 1) }
            : d,
        )
      : exception?.type === 'holiday'
        ? unit.demands.filter((d) => d.day !== exception.day)
        : unit.demands
  return { rows, demand }
}
export function metrics(unit: Workspace, week: string, scenario: Scenario, exception?: Exception) {
  const { rows, demand } = rowsFor(unit, week, scenario, exception)
  const base = rowsFor(unit, week, 'base').rows
  const compare = scenario === 'base' ? rows.map((r) => ({ key: r.key, shifts: r.base })) : base
  const diffs = rows.map((r) =>
    r.shifts.map((s, d) => {
      const old = compare.find((b) => b.key === r.key)?.shifts[d]
      return old === undefined ? false : !sameShift(s, old)
    }),
  )
  const costs = rows.map(cost)
  const preferences = rows.flatMap((r) =>
    r.windows
      .filter((w) => w.kind === 'preference' && activeWindow(w, week))
      .map((w) => fitsPreference(r, w)),
  )
  const cov = coverage(rows, demand)
  return {
    rows,
    cov,
    diffs,
    minimum: cov.reduce((n, c) => n + c.minimum, 0),
    target: cov.reduce((n, c) => n + c.target, 0),
    totalCost: costs.some((c) => c === null)
      ? null
      : costs.reduce<number>((n, c) => n + Math.round((c ?? 0) * 100), 0) / 100 +
        (unit.demo?.week === week && scenario === 'reorganized' ? unit.demo.reorganizedExtra : 0),
    changed: diffs.flat().filter(Boolean).length,
    affected: diffs.filter((row) => row.some(Boolean)).length,
    prefs: preferences.filter(Boolean).length,
    prefCount: preferences.length,
    hours: rows.reduce((sum, row) => sum + total(row.shifts), 0),
  }
}
export const latest = (unit: Workspace, week: string) =>
  unit.publications.find((p) => p.week === week)

export function changesBetween(rows: Published['rows'], previous: Published['rows']) {
  return rows.flatMap((row) => {
    const old = previous.find((p) => p.key === row.key)
    const changes = row.shifts.flatMap((after, day) => {
      const before = old?.shifts[day] ?? null
      return sameShift(before, after) ? [] : [{ day, before, after }]
    })
    return changes.length ? [{ ...row, changes }] : []
  })
}
