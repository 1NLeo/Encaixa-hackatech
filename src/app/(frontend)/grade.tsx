'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useMemo, useState, type FormEvent } from 'react'
import {
  cost,
  dateAt,
  days,
  hours,
  longDays,
  makeShift,
  metrics,
  money,
  moneyShort,
  prettyDate,
  scenarioLabels,
  scenarios,
  span,
  total,
  weekLabel,
  type Exception,
  type Row,
  type Scenario,
  type Workspace,
} from '@/lib/jornada'
import {
  Avatar,
  Field,
  Icon,
  Input,
  SectionTitle,
  Select,
  Title,
  iconButton,
  panel,
  primary,
  secondary,
  tag,
  type IconName,
} from './ui'
import { Modal, SaveForm, WeekPicker, useWorkspace } from './workspace'
import { CacaCompare, CoverageDetail, WeekCoverage } from './caca'

const options: Record<Scenario, string> = {
  base: '5×2 bruto (com lacuna Sáb)',
  reorganized: '5×2 reorganizado',
  hire: '5×2 com contratação simulada',
}
const dots = [
  'bg-[#bee4df]',
  'border border-[#cdd6df] bg-[#f0f3f6]',
  'border border-[#55bdac] bg-[#e2f6f1]',
  'bg-[#ffe198]',
]

function Stat({
  icon,
  label,
  value,
  note,
  color,
}: {
  icon: IconName
  label: string
  value: string
  note: string
  color: string
}) {
  return (
    <article className={`${panel} flex min-w-0 items-start gap-3 p-3.5 sm:p-4`}>
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${color}`}>
        <Icon name={icon} size={17} />
      </span>
      <div className="min-w-0">
        <h2 className="text-[11px] font-bold text-muted lg:text-[12px]">{label}</h2>
        <p className="mt-0.5 text-[20px] leading-tight font-extrabold tracking-[-0.05em] text-ink sm:text-[24px]">
          {value}
        </p>
        <p className="mt-1 text-[10px] leading-snug font-semibold text-muted lg:text-[11px]">
          {note}
        </p>
      </div>
    </article>
  )
}

export function Grade() {
  const { state, week, scenario, setScenario, exception, setException, ready } = useWorkspace()
  const [dialog, setDialog] = useState<
    'compare' | 'coverage' | 'exception' | 'settings' | 'cost' | null
  >(null)
  const [detailDay, setDetailDay] = useState<number | undefined>()
  const [detailTurn, setDetailTurn] = useState<number | undefined>()
  const [personDetail, setPersonDetail] = useState<string | null>(null)
  const [editing, setEditing] = useState<Row | null>(null)
  const calc = useMemo(
    () => (state ? metrics(state, week, scenario, exception) : null),
    [state, week, scenario, exception],
  )
  const base = useMemo(
    () => (state ? metrics(state, week, 'base', exception) : null),
    [state, week, exception],
  )
  const selectedPerson = calc?.rows.find((row) => row.key === personDetail)
  const gap = calc?.cov.find((c) => c.target > 0)
  const need = gap?.segments.find((s) => gap.goal > s.count)
  const close = () => setDialog(null)
  const coverageDialog = (day?: number, turn?: number) => {
    setDetailDay(day)
    setDetailTurn(turn)
    setDialog('coverage')
  }
  const diff =
    calc?.totalCost != null && base?.totalCost != null ? calc.totalCost - base.totalCost : null
  return (
    <>
      <Title
        title="Grade de Jornada"
        subtitle="Planeje os turnos da semana e compare cenários de escala."
      >
        <div className="flex flex-wrap items-center gap-2">
          <WeekPicker />
          <Link href="/publicacao" className={primary}>
            <Icon name="send" size={16} /> Publicar grade
          </Link>
        </div>
      </Title>
      {state?.demo?.week === week && (
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#FFC93C] px-3 py-1.5 text-[11px] font-extrabold text-ink">
          <Icon name="shield" size={14} /> Primeira semana da regra nova · 42 h e 2 folgas (EC
          141/2026)
        </p>
      )}
      <section className="relative isolate mb-4 flex min-h-[172px] items-center overflow-hidden rounded-xl border border-[#cae8e1] bg-linear-to-r from-[#eefaf7] via-[#e1f5ef] to-[#cceee8] px-4 py-4 sm:px-6">
        <div
          className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-[42%] overflow-hidden"
          aria-hidden="true"
        >
          <div className="absolute -top-24 -right-19 size-[330px] rounded-full border border-[#a4dfd4]" />
          <div className="absolute -top-16 -right-11 size-[267px] rounded-full border border-[#a4dfd4]" />
          <div className="absolute -top-8 -right-3 size-[206px] rounded-full border border-[#a4dfd4]" />
          <div className="absolute right-[52%] bottom-6 size-2 rounded-full bg-[#99d8cb]" />
          <div className="absolute top-8 right-[16%] size-2.5 rounded-full bg-[#ffd255]" />
          <Icon name="spark" size={23} className="absolute top-9 right-[52%] text-[#76c9ba]" />
        </div>
        <Image
          src="/encaixa-mascote.webp"
          alt="Mascote do Encaixa segurando uma escala de trabalho"
          width={405}
          height={545}
          className="pointer-events-none absolute right-2 -bottom-8 -z-10 hidden h-[191px] w-auto drop-shadow-[0_9px_12px_#14665925] sm:block md:right-7 xl:right-[8%]"
          preload
        />
        <div className="min-w-0 sm:max-w-[75%]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#b9dfd5] bg-white/70 px-2.5 py-1 text-[9px] font-extrabold tracking-[0.12em] text-[#146b63] uppercase">
            <Icon name="layers" size={12} /> Simulador de escalas
          </span>
          <h2 className="mt-1.5 text-[22px] leading-snug font-extrabold tracking-[-0.04em] text-ink sm:text-[26px]">
            Monte a escala que encaixa.
          </h2>
          <p className="mt-0.5 text-[12px] font-semibold text-[#426b70] sm:text-[13px]">
            Teste alternativas de 5×2 antes de comunicar a equipe.
          </p>
          <div className="mt-3.5 flex flex-wrap items-end gap-2">
            <label className="grid gap-1">
              <span className="text-[11px] font-bold text-ink">Cenário de escala</span>
              <span className="relative flex items-center">
                <Icon
                  name="sliders"
                  size={15}
                  className="pointer-events-none absolute left-2.5 text-teal"
                />
                <select
                  value={scenario}
                  onChange={(e) => setScenario(e.target.value as Scenario)}
                  className="h-10 max-w-full appearance-none rounded-lg border border-[#a7d5cb] bg-white pr-8 pl-8 text-[12px] font-extrabold text-ink"
                >
                  {scenarios.map((s) => (
                    <option key={s} value={s}>
                      {options[s]}
                    </option>
                  ))}
                </select>
                <Icon
                  name="chevronDown"
                  size={13}
                  className="pointer-events-none absolute right-2.5 text-teal"
                />
              </span>
            </label>
            <button
              type="button"
              disabled={!calc}
              onClick={() => setDialog('compare')}
              className={primary}
              data-presentation-primary
            >
              <Icon name="spark" size={15} /> Simular com o Cacá
            </button>
          </div>
        </div>
      </section>
      <section
        aria-label="Indicadores da semana"
        className="mb-4 grid grid-cols-2 gap-2.5 xl:grid-cols-4 xl:gap-3"
      >
        <Stat
          icon="pulse"
          label="Horas sem cobertura"
          value={
            calc
              ? `${calc.target.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} h-pessoa`
              : 'Calculando…'
          }
          note={
            gap
              ? `${longDays[gap.day]} · ${gap.role}`
              : calc
                ? 'Meta de cobertura atingida'
                : 'Meta por turno'
          }
          color="bg-[#fff1d3] text-[#9b6504]"
        />
        <Stat
          icon="wallet"
          label="Custo semanal"
          value={calc?.totalCost != null ? moneyShort(calc.totalCost) : 'Pendente'}
          note={
            diff === null
              ? 'Valores pendentes ou em cálculo'
              : diff === 0
                ? 'Sem diferença vs. referência'
                : `${diff > 0 ? '+' : ''}${money(diff)} vs. referência`
          }
          color="bg-[#e4f4ee] text-[#087c68]"
        />
        <Stat
          icon="heart"
          label="Preferências atendidas"
          value={calc ? `${calc.prefs} de ${calc.prefCount}` : 'Calculando…'}
          note={calc?.prefCount ? 'Preferências registradas' : 'Sem preferências aplicáveis'}
          color="bg-[#eee9fb] text-[#72539b]"
        />
        <Stat
          icon="users"
          label="Pessoas afetadas"
          value={calc ? String(calc.affected) : 'Calculando…'}
          note={
            calc
              ? `${calc.changed} ${calc.changed === 1 ? 'turno alterado' : 'turnos alterados'}`
              : 'Em relação à referência'
          }
          color="bg-[#e5edf9] text-[#366395]"
        />
      </section>
      {calc &&
        (gap && need ? (
          <div
            role="status"
            className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#f2d995] bg-[#fff8e5] px-3.5 py-2.5 text-[#765008]"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-[#ffedb5]">
                <Icon name="warning" size={16} />
              </span>
              <p className="text-[12px]">
                <strong className="font-extrabold">
                  Lacuna de cobertura {gap.day === 5 ? 'no sábado' : `· ${longDays[gap.day]}`}:
                </strong>{' '}
                {gap.role}, {gap.start}–{gap.end} · {need.count} de {gap.goal} pessoas na meta.
              </p>
            </div>
            <button
              type="button"
              onClick={() => coverageDialog(gap.day, gap.start < '18:00' ? 0 : 1)}
              className="flex items-center gap-1 rounded px-1 py-1 text-[12px] font-extrabold hover:underline"
            >
              Ver lacuna <Icon name="arrow" size={14} />
            </button>
          </div>
        ) : (
          <div
            role="status"
            className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#b6dfd1] bg-[#e9f8f1] px-3.5 py-2.5 text-[#226955]"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex size-7 items-center justify-center rounded-md bg-[#d2f0e2]">
                <Icon name="check" size={16} />
              </span>
              <p className="text-[12px] font-bold">
                Mínimo operacional coberto.{' '}
                {calc.target > 0
                  ? `Faltam ${hours(calc.target)}-pessoa para a meta.`
                  : 'Todas as faixas configuradas atingiram a meta.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => coverageDialog()}
              className="flex items-center gap-1 text-[12px] font-extrabold hover:underline"
            >
              Ver cobertura <Icon name="arrow" size={14} />
            </button>
          </div>
        ))}
      {calc && state && <WeekCoverage cov={calc.cov} roles={state.roles} onOpen={coverageDialog} />}
      <section className={panel} aria-label="Tabela de jornada">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
          <SectionTitle
            title="Escala da semana"
            subtitle={
              calc ? `${calc.rows.length} pessoas na grade · ${weekLabel(week)}` : weekLabel(week)
            }
          />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10.5px] font-semibold text-muted">
            {['Turno', 'Folga', 'Alterado', 'Lacuna'].map((label, i) => (
              <span key={label} className="flex items-center gap-1.5">
                <span className={`size-2.5 rounded-[3px] ${dots[i]}`} />
                {label}
              </span>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[870px] table-fixed border-collapse text-left text-[12px]">
            <thead className="border-y border-line bg-[#f7f9fb] text-muted">
              <tr>
                <th
                  scope="col"
                  className="w-[19%] py-2.5 pl-4 text-[10px] font-extrabold tracking-[0.08em] uppercase sm:pl-5"
                >
                  Funcionário
                </th>
                {days.map((day, d) => {
                  const risk = calc?.cov.some((c) => c.day === d && c.target > 0)
                  return (
                    <th
                      key={day}
                      scope="col"
                      className={`w-[10%] py-1.5 text-center ${risk ? 'bg-[#fff0c9] text-[#805307]' : d > 4 ? 'bg-[#f2f6f8]' : ''}`}
                    >
                      <button
                        aria-label={`${longDays[d]}: ver cobertura`}
                        type="button"
                        onClick={() => coverageDialog(d)}
                        disabled={!calc}
                        className="mx-auto flex w-full flex-col items-center rounded py-1 text-[11px] font-extrabold hover:underline"
                      >
                        <span className="inline-flex items-center gap-1">
                          {day}
                          {risk && <Icon name="warning" size={12} />}
                        </span>
                        <span className="font-semibold">{prettyDate(dateAt(week, d))}</span>
                      </button>
                    </th>
                  )
                })}
                <th
                  scope="col"
                  className="w-[11%] pr-2 text-center text-[10px] font-extrabold tracking-[0.06em] uppercase"
                >
                  Carga horária
                </th>
              </tr>
            </thead>
            <tbody>
              {calc?.rows.map((row, i) => (
                <tr
                  key={row.key}
                  className="border-b border-line last:border-b-0 hover:bg-[#fafcfd]"
                >
                  <th scope="row" className="py-2.5 pl-4 font-normal sm:pl-5">
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-label={`Ver escala de ${row.name}`}
                      onClick={() => setPersonDetail(row.key)}
                      className="group flex max-w-full min-w-0 items-center gap-2 rounded-lg text-left"
                    >
                      <Avatar name={row.name} color={row.color} small />
                      <span className="min-w-0">
                        <span className="block truncate text-[12px] font-extrabold text-ink group-hover:text-teal group-hover:underline">
                          {row.name}
                        </span>
                        <span className="block truncate text-[10.5px] text-muted">{row.role}</span>
                      </span>
                    </button>
                  </th>
                  {row.shifts.map((s, d) => {
                    const changed = calc.diffs[i][d]
                    const previous = base?.rows.find((p) => p.key === row.key)?.shifts[d] ?? null
                    const flagged = calc.cov.some((c) => c.day === d && c.target > 0)
                    const conflict =
                      flagged &&
                      !s &&
                      calc.cov.some(
                        (c) => c.day === d && c.target > 0 && row.skills.includes(c.role),
                      )
                    return (
                      <td
                        key={d}
                        className={`px-1 py-2 text-center ${flagged ? 'bg-[#fffaf0]' : d > 4 ? 'bg-[#f8fafb]' : ''}`}
                      >
                        <button
                          type="button"
                          aria-label={`Editar ${longDays[d]} de ${row.name}: ${span(s)}${changed ? ', alterado' : ''}`}
                          title={`${span(s)}${s ? ` · ${s.role} · ${s.breakMinutes} min de intervalo` : ''}${changed ? ' · Alterado' : ''}`}
                          onClick={() => setEditing(row)}
                          className={`inline-flex min-h-[27px] min-w-[69px] items-center justify-center gap-1 rounded-md border px-1.5 text-[10.5px] font-extrabold whitespace-nowrap tabular-nums transition hover:brightness-95 ${changed ? 'border-[#8acdbf] bg-[#def5ee] text-[#146a5d]' : s ? 'border-transparent bg-[#e8f5f2] text-[#196e66]' : conflict ? 'border-[#faeabe] bg-[#fff3d4] text-[#8c6415]' : 'border-transparent bg-[#eff3f6] text-[#607286]'}`}
                        >
                          {changed ? (
                            <span className="space-y-0.5 py-1 text-left">
                              <span className="flex items-center gap-1">
                                <Icon name="edit" size={12} /> Alterado
                              </span>
                              <span className="block whitespace-normal">
                                {span(previous)} → {span(s)}
                              </span>
                            </span>
                          ) : (
                            span(s)
                          )}
                        </button>
                      </td>
                    )
                  })}
                  <td className="px-2 py-1.5">
                    <div className="flex items-center justify-center gap-0.5">
                      <span className="whitespace-nowrap text-[12px] font-extrabold tabular-nums">
                        {hours(total(row.shifts))}
                      </span>
                      <button
                        type="button"
                        className={iconButton}
                        aria-label={`Editar carga horária de ${row.name}`}
                        onClick={() => setEditing(row)}
                      >
                        <Icon name="edit" size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!calc?.rows.length && (
                <tr>
                  <td colSpan={9} className="px-5 py-12 text-center text-sm text-muted">
                    {ready
                      ? 'Nenhum funcionário nesta grade. Adicione alguém na tela Equipe.'
                      : 'Carregando a escala da semana…'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {calc && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-[#fafcfd] px-4 py-2.5 sm:px-5">
            <span className="inline-flex items-center gap-2 text-[11px] font-semibold text-muted">
              <Icon name="clock" size={14} /> Total de {hours(calc.hours)} planejadas
            </span>
            <button
              type="button"
              className="text-[11px] font-extrabold text-teal hover:underline"
              onClick={() => setDialog('cost')}
            >
              Detalhar custos
            </button>
          </div>
        )}
      </section>
      {state && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button className={secondary} onClick={() => setDialog('settings')}>
            <Icon name="settings" size={16} /> Configurações
          </button>
          <button className={secondary} onClick={() => setDialog('exception')}>
            <Icon name="flask" size={16} /> Simular exceção
          </button>
          {exception && (
            <button className={secondary} onClick={() => setException(undefined)}>
              <Icon name="close" size={16} /> Limpar teste
            </button>
          )}
        </div>
      )}
      {exception && (
        <p className="mt-2 text-xs font-bold text-[#875c12]">
          Teste ativo:{' '}
          {exception.type === 'absence'
            ? 'ausência'
            : exception.type === 'peak'
              ? 'pico de demanda'
              : 'feriado sem demanda'}
          , {longDays[exception.day]}. O rascunho permanece intacto.
        </p>
      )}
      {selectedPerson && calc && (
        <IndividualSchedule
          row={selectedPerson}
          week={week}
          coverage={calc.cov}
          close={() => setPersonDetail(null)}
          edit={() => {
            setPersonDetail(null)
            setEditing(selectedPerson)
          }}
        />
      )}
      {editing && state && (
        <ShiftEditor person={editing} unit={state} close={() => setEditing(null)} />
      )}
      {dialog === 'compare' && state && <CacaCompare unit={state} close={close} />}
      {dialog === 'coverage' && calc && state && (
        <CoverageDetail
          cov={calc.cov}
          day={detailDay}
          turn={detailTurn}
          state={state}
          close={close}
          onSimulate={() => setDialog('compare')}
        />
      )}
      {dialog === 'settings' && state && <Settings unit={state} close={close} />}
      {dialog === 'exception' && state && <ExceptionForm unit={state} close={close} />}
      {dialog === 'cost' && calc && state && (
        <Modal
          title="Custo semanal estimado"
          subtitle={`${scenarioLabels[scenario]} · ${weekLabel(week)}`}
          close={close}
        >
          <p className="mb-3 text-sm text-muted">
            Horas contratadas × custo/hora (ou salário semanal, se informado). Extras e encargos
            ficam separados. Valores ausentes deixam o total pendente.
          </p>
          <ul className="divide-y divide-line">
            {calc.rows.map((r) => (
              <li key={r.key} className="flex justify-between gap-2 py-2 text-xs">
                <span>{r.name}</span>
                <strong>{cost(r) === null ? 'Pendente' : money(cost(r)!)}</strong>
              </li>
            ))}
          </ul>
          {state.demo?.week === week && scenario === 'reorganized' && (
            <p className="mt-3 text-xs text-muted">
              Extras da reorganização: +{moneyShort(state.demo.reorganizedExtra)}.
            </p>
          )}
          <p className="mt-4 text-sm font-extrabold">
            Total: {calc.totalCost === null ? 'Pendente' : money(calc.totalCost)} · Orçamento:{' '}
            {state.budget === null ? 'Não informado' : money(state.budget)}
          </p>
        </Modal>
      )}
    </>
  )
}

function IndividualSchedule({
  row,
  week,
  coverage,
  close,
  edit,
}: {
  row: Row
  week: string
  coverage: ReturnType<typeof metrics>['cov']
  close: () => void
  edit: () => void
}) {
  const plannedHours = hours(total(row.shifts))
  const workingDays = row.shifts.filter(Boolean).length
  const summary = [
    { label: 'Horas previstas', value: plannedHours },
    { label: 'Dias trabalhados', value: workingDays },
    { label: 'Folgas', value: days.length - workingDays },
  ]
  return (
    <Modal
      title={row.name}
      subtitle={row.role}
      leading={<Avatar name={row.name} color={row.color} />}
      badge={<span className={`${tag} bg-[#e8f5f2] text-teal`}>{plannedHours}</span>}
      close={close}
      wide
      footer={
        <>
          <button type="button" className={secondary} onClick={edit}>
            <Icon name="edit" size={14} /> Editar turnos
          </button>
          <button type="button" className={primary} data-presentation-primary onClick={close}>
            Fechar
          </button>
        </>
      }
    >
      <SectionTitle icon="calendar" title="Escala individual" subtitle={weekLabel(week)} />
      <dl className="my-4 grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-[#f7f9fb]">
        {summary.map(({ label, value }) => (
          <div key={label} className="px-2.5 py-2.5 sm:px-4">
            <dt className="text-[11px] leading-tight font-bold text-muted">{label}</dt>
            <dd className="mt-1 text-lg leading-tight font-extrabold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <ol aria-label="Turnos da semana" className="grid gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {days.map((day, index) => {
          const shift = row.shifts[index]
          const hasGap =
            shift && coverage.some((c) => c.day === index && c.role === shift.role && c.target > 0)
          const tone = hasGap
            ? 'border-[#d48086] bg-[#fcebed]'
            : shift?.role === 'Cozinha'
              ? 'border-[#79a6d6] bg-[#eaf3fc]'
              : shift?.role === 'Caixa'
                ? 'border-[#d6ab48] bg-[#fff5dc]'
                : 'border-[#61b8ac] bg-[#e8f5f2]'
          const breakHours = Math.floor((shift?.breakMinutes ?? 0) / 60)
          const breakMinutes = (shift?.breakMinutes ?? 0) % 60
          const breakLength = breakHours
            ? `${breakHours}h${breakMinutes ? String(breakMinutes).padStart(2, '0') : ''}`
            : `${breakMinutes} min`
          return (
            <li
              key={day}
              className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2 sm:grid-cols-1 sm:items-stretch sm:grid-rows-[auto_1fr]"
            >
              <p className="leading-tight sm:px-1">
                <span className="sr-only">{longDays[index]}</span>
                <strong className="block text-xs" aria-hidden="true">
                  {day}
                </strong>
                <span className="text-[11px] font-semibold text-muted">
                  {prettyDate(dateAt(week, index))}
                </span>
              </p>
              {shift ? (
                <div className={`rounded-lg border-l-4 p-2 shadow-[0_2px_4px_#172c4e08] ${tone}`}>
                  <p className="text-[12px] font-extrabold tabular-nums">
                    {shift.start} – {shift.end}
                  </p>
                  <p className="mt-0.5 text-xs font-bold">{shift.role}</p>
                  <p className="mt-2 flex items-start gap-1 text-[11px] leading-snug text-muted">
                    <Icon name="pause" size={13} />
                    {shift.breakMinutes ? `${breakLength} de intervalo` : 'Sem intervalo'}
                  </p>
                  {hasGap && <p className="mt-1 text-[11px] font-bold text-[#923c46]">Lacuna</p>}
                </div>
              ) : (
                <div className="flex items-center sm:justify-center sm:rounded-lg sm:border sm:border-dashed sm:border-line">
                  <span className={`${tag} bg-[#eff3f6] text-muted`}>Folga</span>
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </Modal>
  )
}

function ShiftEditor({ person, unit, close }: { person: Row; unit: Workspace; close: () => void }) {
  const { scenario } = useWorkspace()
  const source = person.planned
  const [working, setWorking] = useState(source.map(Boolean))
  const fallback = source.find((s) => s) ?? makeShift(person.role, 10, person.hours)
  return (
    <Modal
      title={`Editar jornada · ${person.name}`}
      subtitle={`${scenarioLabels[scenario]} · jornada contratual de ${person.hours}h`}
      close={close}
      wide
    >
      <SaveForm
        op="shifts"
        close={close}
        success="Jornada atualizada no rascunho."
        params={{ person: person.key }}
      >
        <div className="space-y-2">
          {days.map((d, i) => {
            const s = source[i] ?? fallback
            return (
              <div
                key={d}
                className="grid grid-cols-2 items-end gap-2 rounded-lg border border-line p-2 sm:grid-cols-[78px_repeat(3,minmax(0,1fr))_82px_minmax(100px,1fr)]"
              >
                <label className="flex min-h-10 items-center gap-2 text-xs font-extrabold">
                  <input
                    name={`work${i}`}
                    type="checkbox"
                    checked={working[i]}
                    onChange={(e) =>
                      setWorking(working.map((v, j) => (j === i ? e.target.checked : v)))
                    }
                  />
                  {d}
                </label>
                {working[i] ? (
                  <>
                    <Field label="Entrada">
                      <Input type="time" name={`start${i}`} defaultValue={s.start} required />
                    </Field>
                    <Field label="Saída">
                      <Input type="time" name={`end${i}`} defaultValue={s.end} required />
                    </Field>
                    <Field label="Início da pausa">
                      <Input type="time" name={`pause${i}`} defaultValue={s.pause} required />
                    </Field>
                    <Field label="Pausa (min)">
                      <Input
                        type="number"
                        min={0}
                        max={unit.demo ? 300 : 120}
                        name={`break${i}`}
                        defaultValue={s.breakMinutes}
                        required
                      />
                    </Field>
                    <Field label="Função">
                      <Select name={`role${i}`} defaultValue={s.role}>
                        {person.skills.map((role) => (
                          <option key={role}>{role}</option>
                        ))}
                      </Select>
                    </Field>
                  </>
                ) : (
                  <span className="self-center text-xs font-bold text-muted sm:col-span-5">
                    Folga
                  </span>
                )}
              </div>
            )
          })}
        </div>
        <p className="text-xs text-muted">
          Os intervalos são descontados da carga e não contam na cobertura. Funcionamento:{' '}
          {unit.open}–{unit.close}.
        </p>
      </SaveForm>
    </Modal>
  )
}

function ExceptionForm({ unit, close }: { unit: Workspace; close: () => void }) {
  const { setException } = useWorkspace()
  const [type, setType] = useState<Exception['type']>('absence')
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setException({
      type,
      day: Number(form.get('day')),
      person: String(form.get('person') ?? ''),
      extra: Number(form.get('extra') ?? 1),
    })
    close()
  }
  return (
    <Modal
      title="Simular exceção"
      subtitle="Teste temporário: não altera o rascunho nem a publicação."
      close={close}
    >
      <form onSubmit={submit} className="space-y-3">
        <Field label="Tipo">
          <Select value={type} onChange={(e) => setType(e.target.value as Exception['type'])}>
            <option value="absence">Ausência</option>
            <option value="peak">Aumento de movimento</option>
            <option value="holiday">Feriado sem demanda</option>
          </Select>
        </Field>
        <Field label="Dia">
          <Select name="day" defaultValue="5">
            {longDays.map((d, i) => (
              <option value={i} key={d}>
                {d}
              </option>
            ))}
          </Select>
        </Field>
        {type === 'absence' && (
          <Field label="Pessoa">
            <Select name="person" required>
              {unit.people.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {type === 'peak' && (
          <Field label="Pessoas adicionais por faixa">
            <Input name="extra" type="number" min={1} max={20} defaultValue={1} required />
          </Field>
        )}
        <button type="submit" className={primary}>
          Aplicar simulação
        </button>
      </form>
    </Modal>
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
              <p className="text-sm text-muted">Número da empresa: (61) 3000-0000</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f5ef] px-2.5 py-1 text-xs font-extrabold text-[#185744]">
              <Icon name="check" size={14} /> Conectado · demonstração
            </span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            No produto, o envio usa a API oficial do WhatsApp Business com modelos de mensagem
            aprovados. Nesta demonstração, o envio abre o WhatsApp do celular com a mensagem pronta.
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
