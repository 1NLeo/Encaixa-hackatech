import {
  changesBetween,
  hours,
  latest,
  longDays,
  metrics,
  money,
  scenarioLabels,
  scenarios,
  shiftTime,
  shortWeek,
  type Exception,
  type Scenario,
  type Workspace,
} from '../jornada'
import { relatorioSemanal } from '../whatsapp'
import { descreverExcecao } from './recomendacao'

const nomesCenario: Record<Scenario, string> = {
  base: 'Referência (5x2 bruto)',
  reorganized: 'A · Reorganizar a equipe',
  hire: 'B · Contratar 1 pessoa',
}

/** Monta o contexto da semana a partir da simulação determinística (o gêmeo digital). */
export function contextoSemana(unit: Workspace, week: string, exception?: Exception) {
  const referencia = metrics(unit, week, 'base', exception)
  const linhas: string[] = [`Unidade: ${unit.name}. Semana: ${shortWeek(week)}.`]
  if (exception)
    linhas.push(`Exceção simulada no gêmeo digital (teste, não altera o rascunho): ${descreverExcecao(unit, exception)}.`)
  for (const s of scenarios) {
    const m = metrics(unit, week, s, exception)
    const lacunas = m.cov
      .filter((c) => c.minimum > 0 || c.target > 0)
      .map(
        (c) =>
          `${longDays[c.day]} ${c.start}–${c.end} ${c.role}: faltam ${hours(c.minimum)} h-pessoa para o mínimo e ${hours(c.target)} para a meta`,
      )
    const diferenca =
      m.totalCost !== null && referencia.totalCost !== null ? m.totalCost - referencia.totalCost : null
    linhas.push(
      `Cenário ${nomesCenario[s]}: custo semanal ${m.totalCost === null ? 'indisponível' : money(m.totalCost)}` +
        (s === 'base' || diferenca === null
          ? ''
          : ` (${diferenca >= 0 ? '+' : '−'}${money(Math.abs(diferenca))} em relação à referência)`) +
        `; pessoas afetadas ${m.affected}; turnos alterados ${m.changed}; preferências atendidas ${m.prefs} de ${m.prefCount}; ` +
        (lacunas.length ? `lacunas: ${lacunas.join('; ')}.` : 'sem lacunas de cobertura.'),
    )
  }
  const pub = latest(unit, week)
  const afetados = pub ? changesBetween(pub.rows, pub.previous) : []
  if (pub) {
    linhas.push(`Cenário publicado: ${nomesCenario[pub.scenario]}, versão ${pub.version}.`)
    if (!pub.previous.length)
      linhas.push(
        `É a primeira publicação da semana: toda a equipe (${afetados.map((p) => p.name).join(', ')}) recebe a escala completa. As mudanças de rotina em relação à referência são as do cenário publicado acima.`,
      )
    else for (const p of afetados)
      linhas.push(
        `${p.name}: ` +
          p.changes
            .map(
              ({ day, before, after }) =>
                `${longDays[day]} ${before ? shiftTime(before) : 'folga'} → ${after ? shiftTime(after) : 'folga'}`,
            )
            .join('; '),
      )
  } else linhas.push('Nenhuma escala publicada nesta semana ainda.')

  const publicado = pub ? metrics(unit, week, pub.scenario) : undefined
  const fixo = pub
    ? relatorioSemanal({
        unidade: unit.name,
        semana: week,
        cenario: scenarioLabels[pub.scenario],
        custo: publicado!.totalCost,
        base: referencia.totalCost,
        contratar: metrics(unit, week, 'hire').totalCost,
        cobertura: publicado!.cov.length
          ? `${publicado!.cov.filter((f) => f.minimum === 0).length}/${publicado!.cov.length} faixas com o mínimo atendido`
          : 'sem faixas cadastradas',
        nomes: afetados.map((p) => p.name),
      })
    : relatorioSemanal()
  const texto = linhas.join('\n')
  const consulta = `${texto} cobertura custo pessoas afetadas cenário reorganizar contratar lacuna`
  return { texto, consulta, fixo, publicado: !!pub }
}
