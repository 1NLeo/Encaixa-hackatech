// Recomendação do Cacá em formato estruturado. Os números vêm sempre do gêmeo digital
// (cálculo determinístico); a IA só escolhe e explica. Este arquivo roda no cliente e no servidor.
import {
  hours,
  longDays,
  metrics,
  money,
  scenarios,
  type Exception,
  type Scenario,
  type Workspace,
} from '../jornada'
import { baseEncaixa } from './base-encaixa'

export const nomesCenario: Record<Scenario, string> = {
  base: 'Referência (5x2 bruto)',
  reorganized: 'A · Reorganizar a equipe',
  hire: 'B · Contratar 1 pessoa',
}

export type Recomendacao = {
  cenario: Scenario
  resumo: string
  motivos: string[]
  atencao?: string
  regras: string[]
  fonte: 'ia' | 'fixo'
  modelo?: string
}

export const tituloRegra = (id: string) => baseEncaixa.find((t) => t.id === id)?.titulo ?? id

/** Diferença de custo em texto: "sem custo extra", "+R$ 100,00" ou "−R$ 50,00". */
export function textoDiferenca(diferenca: number | null) {
  if (diferenca === null) return 'custo indisponível'
  if (Math.abs(diferenca) < 0.005) return 'sem custo extra'
  return `${diferenca > 0 ? '+' : '−'}${money(Math.abs(diferenca))}`
}

/** Percentual de h-pessoa da meta atendidas na semana (todas as faixas). */
export function coberturaPct(m: ReturnType<typeof metrics>) {
  const total = m.cov.reduce(
    (n, c) => n + c.segments.reduce((s, t) => s + (c.goal * (t.end - t.start)) / 60, 0),
    0,
  )
  return total ? Math.round((100 * (total - m.target)) / total) : null
}

export function descreverExcecao(unit: Workspace, e: Exception) {
  const nome = longDays[e.day]?.toLowerCase() ?? ''
  const dia = `${e.day >= 5 ? 'no' : 'na'} ${nome}`
  if (e.type === 'absence') {
    const pessoa = unit.people.find((p) => p.key === e.person)?.name ?? 'alguém'
    return `ausência de ${pessoa} ${dia}`
  }
  if (e.type === 'peak') return `pico de movimento ${dia} (+${e.extra ?? 1} por faixa)`
  return `feriado sem demanda ${dia}`
}

/** Recomendação sem IA: menor lacuna no mínimo, depois menor custo, depois menos pessoas afetadas. */
export function recomendacaoFixa(unit: Workspace, week: string, exception?: Exception): Recomendacao {
  const ms = scenarios.map((s) => ({ s, m: metrics(unit, week, s, exception) }))
  const ref = ms[0].m
  const ordem = [...ms].sort(
    (a, b) =>
      a.m.minimum - b.m.minimum ||
      a.m.target - b.m.target ||
      (a.m.totalCost ?? Infinity) - (b.m.totalCost ?? Infinity) ||
      a.m.affected - b.m.affected,
  )
  const { s, m } = ordem[0]
  const dif = m.totalCost !== null && ref.totalCost !== null ? m.totalCost - ref.totalCost : null
  const contratar = ms[2].m
  const motivos: string[] = []
  if (m.minimum === 0) motivos.push('Cobre o mínimo de pessoas em todas as faixas da semana.')
  else motivos.push(`É o cenário com a menor lacuna: faltam ${hours(m.minimum)}-pessoa para o mínimo.`)
  motivos.push(
    dif === null
      ? 'O custo não pôde ser calculado para todos.'
      : `Custo da semana ${money(m.totalCost!)} (${textoDiferenca(dif)} em relação à referência).`,
  )
  if (s !== 'hire' && contratar.totalCost !== null && m.totalCost !== null && contratar.totalCost > m.totalCost)
    motivos.push(`Sai ${money(contratar.totalCost - m.totalCost)} mais barato que contratar.`)
  else motivos.push(`Muda o horário de ${m.affected} ${m.affected === 1 ? 'pessoa' : 'pessoas'}.`)
  const faixas = m.cov.filter((c) => c.minimum > 0)
  return {
    cenario: s,
    resumo:
      s === 'base'
        ? 'Manter a referência é o melhor caminho nesta semana.'
        : s === 'reorganized'
          ? 'Reorganizar a equipe resolve a semana sem contratar.'
          : 'Contratar meio período é o caminho que cobre a semana.',
    motivos: motivos.slice(0, 3),
    atencao: faixas.length
      ? `Ainda ${faixas.length === 1 ? 'falta cobertura' : 'faltam coberturas'} em ${faixas
          .slice(0, 3)
          .map((c) => `${longDays[c.day].toLowerCase()} ${c.start}–${c.end}`)
          .join(', ')}: ${hours(m.minimum)}-pessoa abaixo do mínimo.`
      : undefined,
    regras: ['RN04', 'RN07', 'RN10'],
    fonte: 'fixo',
  }
}
