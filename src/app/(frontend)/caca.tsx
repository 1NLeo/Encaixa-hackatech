'use client'

import Image from 'next/image'
import Link from 'next/link'
import {
  activeWindow,
  changesBetween,
  clock,
  cost,
  days,
  hours,
  longDays,
  metrics,
  moneyShort,
  plainTime,
  rowError,
  scenarios,
  type Shift,
  type Workspace,
} from '@/lib/jornada'
import { Icon, SectionTitle, panel, primary, secondary, tag } from './ui'
import { Modal, useWorkspace } from './workspace'
import { useEffect, useState } from 'react'
import { perguntarCaca, recomendarCaca, type RespostaIA } from './ia-actions'
import {
  coberturaPct,
  nomesCenario,
  recomendacaoFixa,
  textoDiferenca,
  tituloRegra,
  type Recomendacao,
} from '@/lib/ia/recomendacao'

function RecomendacaoCaca({
  rec,
  unit,
  week,
  exception,
  carregando,
}: {
  rec: Recomendacao
  unit: Workspace
  week: string
  exception?: Parameters<typeof metrics>[3]
  carregando: boolean
}) {
  const ref = metrics(unit, week, 'base', exception)
  const m = metrics(unit, week, rec.cenario, exception)
  const dif = m.totalCost !== null && ref.totalCost !== null ? m.totalCost - ref.totalCost : null
  const antes = coberturaPct(ref)
  const depois = coberturaPct(m)
  return (
    <section
      aria-live="polite"
      aria-busy={carregando}
      className="rounded-2xl border border-[#e8eef2] bg-white p-4 shadow-[0_1px_2px_#1e2a4a0a] sm:p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs font-bold tracking-wide text-muted uppercase">O Cacá recomenda</p>
        <span className={`${tag} ${rec.fonte === 'ia' ? 'bg-[#fff4d4] text-ink' : 'bg-[#f2f4f7] text-[#475467]'}`}>
          <Icon name="spark" size={12} />
          {carregando ? 'Analisando…' : rec.fonte === 'ia' ? 'IA · baseado na simulação' : 'Cálculo do Encaixa'}
        </span>
      </div>
      <h3 className="mt-1 text-xl font-extrabold tracking-[-0.01em] text-ink">{nomesCenario[rec.cenario]}</h3>
      <p className="mt-1 text-sm text-ink">{rec.resumo}</p>
      <ul className="mt-3 space-y-1.5">
        {rec.motivos.map((motivo) => (
          <li key={motivo} className="flex items-start gap-2 text-sm text-ink">
            <Icon name="check" size={16} className="mt-0.5 shrink-0 text-teal" />
            {motivo}
          </li>
        ))}
      </ul>
      <dl className="mt-4 grid grid-cols-3 gap-2">
        {[
          ['Custo', textoDiferenca(dif)],
          ['Pessoas afetadas', String(m.affected)],
          ['Cobertura', antes === null || depois === null ? 'sem meta' : antes === depois ? `${depois}%` : `${antes}% → ${depois}%`],
        ].map(([rotulo, valor]) => (
          <div key={rotulo} className="rounded-xl bg-[#f4f6f8] px-3 py-2">
            <dt className="text-[11px] font-bold text-muted">{rotulo}</dt>
            <dd className="caca-number text-base font-extrabold text-ink">{valor}</dd>
          </div>
        ))}
      </dl>
      {rec.atencao && (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-[#FFC93C] px-3 py-2 text-sm font-bold text-[#1E2A4A]">
          <Icon name="warning" size={16} className="mt-0.5 shrink-0" />
          {rec.atencao}
        </p>
      )}
      {rec.regras.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Regras usadas">
          {rec.regras.map((r) => (
            <li key={r}>
              <span title={tituloRegra(r)} className={`${tag} cursor-help bg-[#e7f5f1] text-teal`}>
                {r}
                <span className="sr-only">: {tituloRegra(r)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

type Entry = ReturnType<typeof metrics>['cov'][number]
const deficit = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} h-pessoa`
const isLunch = (c: Entry) => c.start < '18:00'
export const turnNames = ['Almoço', 'Jantar'] as const
export function gapBadge(entry: Pick<Entry, 'minimum' | 'target'>) {
  return entry.minimum > 0
    ? ({ label: 'Abaixo do mínimo', icon: 'close', color: 'bg-[#fff1ef] text-[#B42318]' } as const)
    : entry.target > 0
      ? ({
          label: `Faltam ${deficit(entry.target)}`,
          icon: 'warning',
          color: 'bg-[#FFC93C] text-ink',
        } as const)
      : ({ label: 'Coberto', icon: 'check', color: 'bg-[#e4f4ed] text-[#185744]' } as const)
}

export function WeekCoverage({
  cov,
  roles,
  onOpen,
}: {
  cov: Entry[]
  roles: string[]
  onOpen: (day: number, turn: number) => void
}) {
  return (
    <section className={`${panel} mb-4`} aria-label="Cobertura da semana">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-5">
        <SectionTitle
          icon="pulse"
          title="Cobertura da semana"
          subtitle="Pessoas escaladas / meta por função."
        />
        <span className="text-xs font-semibold text-muted">Terça a domingo · Segunda fechada</span>
      </div>
      <div
        className="overflow-x-auto"
        tabIndex={0}
        role="region"
        aria-label="Tabela de cobertura por dia e turno"
      >
        <table className="w-full min-w-[960px] table-fixed border-collapse text-left">
          <thead className="border-y border-line bg-[#f7f9fb] text-[11px] text-muted">
            <tr>
              <th scope="col" className="w-[94px] p-2.5 pl-4">
                Turno
              </th>
              {days.map((d, i) => (
                <th
                  scope="col"
                  key={d}
                  className={`p-2.5 text-center font-extrabold ${i === 5 ? 'bg-[#fff5d8] text-ink' : ''}`}
                >
                  {longDays[i]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {turnNames.map((turn, t) => (
              <tr key={turn} className="border-b border-line last:border-b-0 align-top">
                <th scope="row" className="py-3 pl-4 text-xs font-extrabold">
                  {turn}
                  <span className="mt-1 block whitespace-nowrap text-[10px] font-semibold text-muted">
                    {t === 0 ? '11h–15h' : '18h–22h'}
                  </span>
                </th>
                {days.map((_, d) => {
                  const entries = cov.filter((c) => c.day === d && isLunch(c) === (t === 0))
                  const items = roles.map((role) => {
                    const list = entries.filter((c) => c.role === role)
                    const limit = list.sort(
                      (a, b) =>
                        b.minimum - a.minimum ||
                        b.target - a.target ||
                        b.goal - a.goal ||
                        a.floor - b.floor,
                    )[0]
                    return {
                      role,
                      limit,
                      minimum: list.reduce((n, c) => n + c.minimum, 0),
                      target: list.reduce((n, c) => n + c.target, 0),
                    }
                  })
                  const warning = items.some((c) => c.target > 0)
                  return (
                    <td
                      key={d}
                      className={`border-l border-line p-1.5 ${warning ? 'bg-[#fffbef]' : d === 0 ? 'bg-[#f6f8fb]' : ''}`}
                    >
                      {entries.length ? (
                        <button
                          type="button"
                          onClick={() => onOpen(d, t)}
                          aria-label={`${longDays[d]} · ${turn}${warning ? ' · ver lacuna' : ' · ver cobertura'}`}
                          className="grid w-full gap-1 rounded-md px-0.5 py-0.5 text-left hover:bg-[#edf7f4]"
                        >
                          {items.map((item) => {
                            if (!item.limit)
                              return (
                                <span
                                  key={item.role}
                                  className="flex justify-between gap-1 px-1 py-1 text-[10px] text-muted"
                                >
                                  {item.role}
                                  <span>Sem meta</span>
                                </span>
                              )
                            const badge = gapBadge(item)
                            return (
                              <span
                                key={item.role}
                                className={`rounded-md px-1.5 py-1 ${badge.color}`}
                              >
                                <span className="flex items-center justify-between gap-1 text-[10px] font-extrabold">
                                  <span>{item.role}</span>
                                  <span className="tabular-nums">
                                    {item.limit.floor}/{item.limit.goal}
                                  </span>
                                </span>
                                <span className="flex items-center gap-1 text-[9px] leading-snug font-bold">
                                  <Icon name={badge.icon} size={11} />
                                  {badge.label}
                                </span>
                              </span>
                            )
                          })}
                        </button>
                      ) : (
                        <span className="flex items-center justify-center gap-1 py-5 text-xs text-[#8a9aab]">
                          {d === 0 ? (<><Icon name="lock" size={12} /> Fechado</>) : (<><span aria-hidden="true">—</span><span className="sr-only">Sem demanda</span></>)}
                        </span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function CoverageDetail({
  cov,
  day,
  turn,
  state,
  onSimulate,
  close,
}: {
  cov: Entry[]
  day?: number
  turn?: number
  state: Workspace
  onSimulate: () => void
  close: () => void
}) {
  const { week } = useWorkspace()
  const applicable = cov.filter(
    (c) =>
      (day === undefined || c.day === day) && (turn === undefined || isLunch(c) === (turn === 0)),
  )
  const gap = applicable.find((c) => c.target > 0)
  const segment = gap?.segments.find((s) => s.count < gap.goal)
  const mainGap = week === state.demo?.week && gap?.day === 5 && gap.role === 'Salão'
  return (
    <Modal
      title={gap ? 'Entenda a lacuna' : 'Cobertura por turno'}
      subtitle={
        day !== undefined
          ? `${longDays[day]}${turn === undefined ? '' : ` · ${turnNames[turn]}`}`
          : 'Confira as faixas da semana'
      }
      close={close}
      side
    >
      {gap && segment && (
        <div className="mb-4 rounded-xl border border-[#edce78] bg-[#fff5d8] p-4 text-ink">
          <p className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide">
            <Icon name="warning" size={17} /> {gapBadge(gap).label}
          </p>
          <p className="text-base font-extrabold">
            {longDays[gap.day]}, {plainTime(clock(segment.start))} às{' '}
            {plainTime(clock(segment.end))}: {gap.role === 'Salão' ? 'o salão' : gap.role} tem{' '}
            {segment.count} pessoas e a meta é {gap.goal}.
          </p>
        </div>
      )}
      {mainGap && (
        <div className={`${panel} mb-4 p-4`}>
          <h3 className="mb-2 font-extrabold">Quem pode cobrir</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <strong>Rafa</strong> · chega a partir das 10h
            </li>
            <li>
              <strong>Sônia</strong> · troca de folga
            </li>
          </ul>
        </div>
      )}
      {gap && (
        <button type="button" className={`${primary} mb-5 w-full`} onClick={onSimulate}>
          <Icon name="spark" size={17} /> Simular com o Cacá <Icon name="arrow" size={16} />
        </button>
      )}
      <div className="divide-y divide-line">
        {applicable.map((c) => {
          const b = gapBadge(c)
          return (
            <article key={`${c.day}-${c.role}-${c.start}`} className="py-2.5 text-sm">
              <p className="font-bold">
                {c.role} · {c.start}–{c.end}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className={`${tag} ${b.color}`}>
                  <Icon name={b.icon} size={13} />
                  {b.label}
                </span>
                <span className="text-xs text-muted">
                  {c.floor} pessoas · mínimo {c.min} · meta {c.goal}
                </span>
              </div>
            </article>
          )
        })}
        {!applicable.length && (
          <p className="text-sm text-muted">Não há demanda cadastrada para este dia.</p>
        )}
      </div>
    </Modal>
  )
}

function rate(cov: Entry[], turn: number) {
  const list = cov.filter((c) => isLunch(c) === (turn === 0))
  const full = list.reduce(
    (n, c) => n + c.segments.reduce((m, t) => m + (c.goal * (t.end - t.start)) / 60, 0),
    0,
  )
  const missing = list.reduce((n, c) => n + c.target, 0)
  return full ? Math.round((100 * (full - missing)) / full) : null
}
const changeTime = (s: Shift | null) => (s ? plainTime(s.start) : 'folga')
const titles = ['Referência', 'A · Reorganizar a equipe', 'B · Contratar 1 pessoa']
export function CacaCompare({
  unit,
  close,
  autoIa = false,
}: {
  unit: Workspace
  close: () => void
  autoIa?: boolean
}) {
  const { week, setScenario, setPublicationChoice, exception } = useWorkspace()
  const comparisons = scenarios.map((s) => metrics(unit, week, s, exception))
  const base = comparisons[0]
  const [recIa, setRecIa] = useState<Recomendacao | null>(null)
  const [recomendando, setRecomendando] = useState(false)
  const rec = recIa ?? recomendacaoFixa(unit, week, exception)
  async function recomendar() {
    if (recomendando) return
    setRecomendando(true)
    try {
      const r = await recomendarCaca(week, exception)
      if (r) setRecIa(r)
    } catch {
      // segue com o cálculo do Encaixa
    } finally {
      setRecomendando(false)
    }
  }
  useEffect(() => {
    if (autoIa) void recomendar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoIa])
  const rafa = unit.people.find((p) => p.key === 'rafa')
  const [ia, setIa] = useState<RespostaIA | null>(null)
  const [pensando, setPensando] = useState(false)
  const [pergunta, setPergunta] = useState('')
  async function perguntar(modo: 'simulador' | 'pergunta') {
    if (pensando) return
    setPensando(true)
    try {
      const r = await perguntarCaca(week, modo, pergunta)
      setIa(r.relatorio ? r : null)
    } catch {
      setIa(null)
    } finally {
      setPensando(false)
    }
  }
  return (
    <Modal
      title="Uma semana, dois cenários"
      subtitle="Mesma semana · mesma demanda. Nada muda para a equipe até você aprovar."
      close={close}
      expanded
    >
      <div className="grid items-start gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl bg-[#edf8f4] p-4 lg:flex-col lg:items-center">
            <Image
              src="/encaixa-mascote.webp"
              width={405}
              height={545}
              alt="Cacá, mascote do Encaixa"
              className="h-[82px] w-auto shrink-0 lg:h-[130px]"
            />
            <div className="w-full space-y-3">
              <div
                aria-live="polite"
                className="rounded-xl bg-white p-3 text-sm leading-relaxed font-bold text-ink shadow-[0_1px_3px_#1e2a4a14]"
              >
                {pensando || recomendando ? (
                  'Estou analisando a simulação…'
                ) : ia ? (
                  <>
                    <span className={`${tag} mb-2 bg-[#fff4d4] text-ink`}>
                      <Icon name="spark" size={12} /> IA · baseado na simulação
                    </span>
                    <span className="block font-semibold">{ia.relatorio}</span>
                    {ia.regras.length > 0 && (
                      <span className="mt-2 flex flex-wrap gap-1">
                        {ia.regras.map((r) => (
                          <span key={r} className={`${tag} bg-[#e7f5f1] px-2 py-0.5 text-teal`}>
                            {r}
                          </span>
                        ))}
                      </span>
                    )}
                  </>
                ) : (
                  'Testei os cenários com os mesmos números. Minha recomendação está ao lado.'
                )}
              </div>
              <button
                type="button"
                className={`${secondary} min-h-11 w-full`}
                disabled={pensando || recomendando}
                onClick={() => {
                  setIa(null)
                  void recomendar()
                }}
              >
                <Icon name="spark" size={15} className="text-[#b47809]" /> Perguntar ao Cacá (IA)
              </button>
              <form
                className="flex gap-1.5"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (pergunta.trim()) void perguntar('pergunta')
                }}
              >
                <label className="sr-only" htmlFor="pergunta-caca">
                  Pergunte ao Cacá
                </label>
                <input
                  id="pergunta-caca"
                  className="min-h-11 w-full min-w-0 rounded-lg border border-line bg-white px-3 text-sm"
                  placeholder="Pergunte ao Cacá…"
                  maxLength={300}
                  value={pergunta}
                  onChange={(e) => setPergunta(e.target.value)}
                />
                <button
                  type="submit"
                  aria-label="Enviar pergunta"
                  className={`${primary} min-h-11 px-3`}
                  disabled={pensando || !pergunta.trim()}
                >
                  <Icon name="send" size={16} />
                </button>
              </form>
            </div>
          </div>
          {rafa?.windows.length ? (
            <div className="rounded-2xl bg-[#f5f8fa] p-4 text-xs leading-snug">
              <p className="mb-2 font-extrabold">{rafa.name}</p>
              <ul className="space-y-2 text-muted">
                {rafa.windows
                  .filter((w) => activeWindow(w, week))
                  .map((w, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <Icon
                        name={w.kind === 'preference' ? 'star' : 'lock'}
                        size={14}
                        className="shrink-0 text-teal"
                      />
                      <span>
                        {w.label} ({w.kind === 'preference' ? 'orienta' : 'bloqueia'})
                      </span>
                    </li>
                  ))}
              </ul>
            </div>
          ) : null}
        </div>
        <div className="min-w-0 space-y-4">
        <RecomendacaoCaca
          rec={rec}
          unit={unit}
          week={week}
          exception={exception}
          carregando={recomendando}
        />
        <div className="grid items-stretch gap-3 md:grid-cols-3">
          {scenarios.map((s, i) => {
            const m = comparisons[i]
            const delta =
              m.totalCost == null || base.totalCost == null ? null : m.totalCost - base.totalCost
            const changes = changesBetween(m.rows.filter((r) => !r.simulated), base.rows)
            const reforco = m.rows.find((r) => r.simulated)
            const turnoReforco = reforco?.shifts.find(Boolean)
            const valid = m.rows.every((r) => !rowError(r, r.shifts, week, unit, true))
            return (
              <article
                key={s}
                className={`flex min-w-0 flex-col rounded-2xl bg-white p-5 ${rec.cenario === s ? 'ring-2 ring-[#FFC93C] shadow-[0_8px_24px_#d09a2b24]' : 'ring-1 ring-line'}`}
              >
                <div className="min-h-[64px]">
                  {rec.cenario === s && (
                    <span className={`${tag} mb-1.5 bg-[#FFC93C] text-ink`}>
                      <Icon name="spark" size={12} /> Recomendado pelo Cacá
                    </span>
                  )}
                  <h3 className="text-base leading-tight font-extrabold text-ink">{titles[i]}</h3>
                  {i === 0 && <p className="mt-1 text-xs text-muted">5×2 bruto</p>}
                  {i === 2 && (
                    <p className="mt-1 text-xs text-muted">
                      Meio período · sexta e sábado no almoço
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <CompareStep n={1} title="Cobertura">
                    {turnNames.map((t, j) => {
                      const percent = rate(m.cov, j)
                      return (
                        <div key={t} className="mb-1.5">
                          <p className="mb-0.5 flex justify-between gap-1 text-xs font-bold">
                            <span>{t}</span>
                            <span className={percent !== null ? 'caca-number' : undefined}>
                              {percent === null ? 'Sem meta' : `${percent}%`}
                            </span>
                          </p>
                          {percent !== null && (
                            <progress
                              aria-label={`Cobertura do ${t.toLowerCase()}`}
                              value={percent}
                              max={100}
                              className="block h-1.5 w-full accent-teal"
                            />
                          )}
                        </div>
                      )
                    })}
                    {m.target > 0 && (
                      <p className="flex items-center gap-1 text-[11px] font-bold text-ink">
                        <Icon name="warning" size={13} /> Faltam {deficit(m.target)}
                      </p>
                    )}
                  </CompareStep>
                  <CompareStep n={2} title="Custo semanal">
                    <p className="caca-number text-[28px] leading-tight font-extrabold tracking-tight">
                      {m.totalCost == null ? 'Pendente' : moneyShort(m.totalCost)}
                    </p>
                    <p className="text-[11px] text-muted">
                      {delta === null
                        ? 'Diferença pendente'
                        : i === 0
                          ? 'Valor de referência'
                          : `${delta >= 0 ? '+' : '−'}${moneyShort(Math.abs(delta))} em relação à referência`}
                    </p>
                  </CompareStep>
                  <CompareStep n={3} title="Rotina">
                    <p className="text-xs font-extrabold">
                      <span className="caca-number">{m.affected}</span>{' '}
                      {m.affected === 1 ? 'pessoa' : 'pessoas'} ·{' '}
                      <span className="caca-number">{m.changed}</span>{' '}
                      {m.changed === 1 ? 'turno alterado' : 'turnos alterados'}
                    </p>
                    {changes.map((p) => (
                      <p key={p.key} className="mt-1 text-[11px] leading-snug text-muted">
                        <strong className="text-ink">{p.name}:</strong>{' '}
                        {p.changes.length === 2 &&
                        p.changes.some((c) => !c.before) &&
                        p.changes.some((c) => !c.after)
                          ? `folga ${longDays[p.changes.find((c) => !c.before)!.day].toLowerCase()} → ${longDays[p.changes.find((c) => !c.after)!.day].toLowerCase()}`
                          : p.changes
                              .map(
                                (c) =>
                                  `${longDays[c.day].toLowerCase()} ${changeTime(c.before)} → ${changeTime(c.after)}`,
                              )
                              .join(' · ')}
                      </p>
                    ))}
                    {reforco && (
                      <p className="mt-1 text-[11px] font-bold text-teal">
                        Reforço:{' '}
                        {reforco.shifts
                          .flatMap((s, d) => (s ? [longDays[d].toLowerCase()] : []))
                          .join(' e ')}
                        {turnoReforco
                          ? `, ${plainTime(turnoReforco.start)} às ${plainTime(turnoReforco.end)}`
                          : ''}
                      </p>
                    )}
                  </CompareStep>
                </div>
                <div className="mt-3 mb-2 space-y-1.5 text-[11px] font-bold text-muted">
                  <p className="flex items-center gap-1.5">
                    <Icon name="heart" size={14} />
                    {m.prefCount
                      ? `${m.prefs} de ${m.prefCount} preferências atendidas`
                      : 'Sem preferências registradas'}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Icon name={valid ? 'check' : 'warning'} size={14} />
                    {valid
                      ? `${unit.demo?.dailyLimit ? `Até ${unit.demo.dailyLimit}h por dia` : '42 h'} · 2 folgas`
                      : 'Revise a carga horária ou as folgas'}
                  </p>
                </div>
                <details className="mb-3 rounded-md px-0.5 text-[11px]">
                  <summary className="font-extrabold text-teal underline">Como calculamos?</summary>
                  <p className="mt-1.5 text-muted">
                    Horas contratadas × custo/hora. Extras e encargos separados, sem dupla contagem.
                  </p>
                  {unit.demo?.week === week && (
                    <p className="mt-1 text-muted">
                      {s === 'reorganized'
                        ? `Extras: ${moneyShort(unit.demo.reorganizedExtra)}.`
                        : s === 'hire'
                          ? `Reforço: ${hours(unit.demo.hire.hours)} × ${moneyShort(unit.demo.hire.hourly ?? 0)} + ${moneyShort(unit.demo.hire.extras)} em extras = ${moneyShort(cost(unit.demo.hire) ?? 0)}.`
                          : 'Sem extras neste cenário.'}
                    </p>
                  )}
                </details>
                <div className="mt-auto">
                  <Link
                    href="/publicacao"
                    className={`${rec.cenario === s ? primary : secondary} w-full`}
                    data-presentation-primary={rec.cenario === s || undefined}
                    onClick={() => {
                      setScenario(s)
                      setPublicationChoice(s)
                      close()
                    }}
                  >
                    Escolher e publicar <Icon name="arrow" size={14} />
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
        </div>
      </div>
    </Modal>
  )
}

function CompareStep({
  n,
  title,
  children,
}: {
  n: number
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="border-t border-line pt-3" data-step={n}>
      <h4 className="mb-1.5 text-xs font-bold tracking-wide text-muted uppercase">{title}</h4>
      {children}
    </div>
  )
}
