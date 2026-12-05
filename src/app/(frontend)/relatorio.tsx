'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  days,
  hours,
  latest,
  longDays,
  metrics,
  money,
  plainTime,
  scenarios,
  shiftTime,
  shortDate,
  shortWeek,
  total,
  type Shift,
} from '@/lib/jornada'
import {
  coberturaPct,
  nomesCenario,
  recomendacaoFixa,
  textoDiferenca,
  tituloRegra,
  type Recomendacao,
} from '@/lib/ia/recomendacao'
import { encaixaSlogan, nomeExibicao } from '@/lib/whatsapp'
import { recomendarCaca } from './ia-actions'
import { Icon, primary, secondary } from './ui'
import { useWorkspace } from './workspace'

const turnos = [
  { nome: 'Almoço', entra: (s: Shift) => s.start < '15:00' },
  { nome: 'Jantar', entra: (s: Shift) => s.end > '18:00' },
]
const th = 'border-b border-[#c9d2da] px-2 py-1.5 text-left text-[10px] font-extrabold uppercase'
const td = 'border-b border-[#e8eef2] px-2 py-1.5 align-top'

/** Relatório geral da semana, pronto para salvar em PDF pelo navegador (A4). */
export function Relatorio() {
  const { state, week, scenario, exception } = useWorkspace()
  const [alvo, setAlvo] = useState<HTMLElement | null>(null)
  const [rec, setRec] = useState<Recomendacao | null>(null)
  const [carregando, setCarregando] = useState(true)
  useEffect(() => setAlvo(document.body), [])
  useEffect(() => {
    let ativo = true
    setCarregando(true)
    recomendarCaca(week)
      .then((r) => ativo && setRec(r))
      .catch(() => {})
      .finally(() => ativo && setCarregando(false))
    return () => {
      ativo = false
    }
  }, [week])
  if (!alvo || !state) return null

  const pub = latest(state, week)
  const cenario = pub?.scenario ?? scenario
  const m = metrics(state, week, cenario)
  const ref = metrics(state, week, 'base')
  const recomendacao = rec ?? recomendacaoFixa(state, week)
  const linhas = pub?.rows ?? m.rows
  const lacunas = m.cov.filter((c) => c.minimum > 0)
  const totalHoras = linhas.reduce((n, r) => n + total(r.shifts), 0)
  const unidade = nomeExibicao(state.name)
  const hoje = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
  const cargo = (key: string) => state.people.find((p) => p.key === key)?.role ?? ''

  return createPortal(
    <div
      id="relatorio-impressao"
      className="fixed inset-0 z-[100] overflow-auto bg-[#eef1f4] print:static print:overflow-visible print:bg-white"
    >
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-[#e8eef2] bg-white px-4 py-3 print:hidden">
        <Link href="/publicacao" className={secondary}>
          <Icon name="chevronLeft" size={16} /> Voltar
        </Link>
        <button type="button" className={primary} onClick={() => window.print()}>
          <Icon name="copy" size={16} /> Baixar PDF
        </button>
        <p className="text-xs text-muted">
          Na janela de impressão, escolha <strong>Salvar como PDF</strong>, papel A4.
          {carregando && ' Preparando o resumo do Cacá…'}
        </p>
      </div>
      <article className="relatorio mx-auto my-6 max-w-[210mm] bg-white px-[14mm] py-[12mm] text-[11px] leading-snug text-[#1E2A4A] shadow-lg print:m-0 print:max-w-none print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-4 border-b-4 border-[#1FA39A] pb-4">
          <div>
            <p className="flex items-center gap-2 text-xl font-extrabold text-[#1E2A4A]">
              <img src="/encaixa-icone.png" alt="" className="size-9" /> Encaixa
            </p>
            <h1 className="mt-3 text-2xl font-extrabold">Relatório geral da semana</h1>
            <p className="text-sm">
              {unidade} · semana de {shortWeek(week)}
            </p>
          </div>
          <dl className="text-right text-[11px]">
            <dt className="font-bold">Escala publicada</dt>
            <dd>{pub ? `Versão ${pub.version} · ${nomesCenario[pub.scenario]}` : 'Ainda não publicada (rascunho)'}</dd>
            <dt className="mt-1 font-bold">Gerado em</dt>
            <dd>{hoje}</dd>
            {exception && <dd className="mt-1 font-bold">Teste de exceção ativo na tela, não incluído</dd>}
          </dl>
        </header>

        <section className="mt-5 break-inside-avoid">
          <h2 className="text-base font-extrabold">Resumo do Cacá</h2>
          <p className="mt-1 text-xs">
            <strong>Recomendação: {nomesCenario[recomendacao.cenario]}.</strong> {recomendacao.resumo}
          </p>
          <ul className="mt-1 list-disc pl-5">
            {recomendacao.motivos.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          {recomendacao.atencao && (
            <p className="mt-2 border-l-4 border-[#FFC93C] bg-[#fff8e1] px-2 py-1 font-bold">
              Atenção: {recomendacao.atencao}
            </p>
          )}
          <p className="mt-1 text-[10px] text-[#475467]">
            {recomendacao.fonte === 'ia'
              ? 'Texto da IA, com base nos números calculados pelo Encaixa.'
              : 'Texto do cálculo do Encaixa.'}
          </p>
        </section>

        <section className="mt-5 break-inside-avoid">
          <h2 className="text-base font-extrabold">Comparação dos cenários</h2>
          <table className="mt-2 w-full border-collapse">
            <thead>
              <tr>
                {['Cenário', 'Cobertura', 'Lacuna (mínimo)', 'Custo semanal', 'Diferença', 'Pessoas afetadas'].map(
                  (h) => (
                    <th key={h} className={th}>
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {scenarios.map((s) => {
                const x = metrics(state, week, s)
                const dif = x.totalCost !== null && ref.totalCost !== null ? x.totalCost - ref.totalCost : null
                const pct = coberturaPct(x)
                return (
                  <tr key={s} className={s === cenario ? 'bg-[#eef8f6] font-bold' : ''}>
                    <td className={td}>
                      {nomesCenario[s]}
                      {s === cenario && pub ? ' (publicado)' : ''}
                    </td>
                    <td className={td}>{pct === null ? 'sem meta' : `${pct}%`}</td>
                    <td className={td}>{x.minimum ? `${hours(x.minimum)}-pessoa` : 'sem lacuna'}</td>
                    <td className={td}>{x.totalCost === null ? 'indisponível' : money(x.totalCost)}</td>
                    <td className={td}>{s === 'base' ? 'referência' : textoDiferenca(dif)}</td>
                    <td className={td}>{x.affected}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>

        <section className="mt-5">
          <h2 className="text-base font-extrabold">Escala da semana</h2>
          <table className="mt-2 w-full border-collapse text-[10px]">
            <thead>
              <tr>
                <th className={th}>Pessoa</th>
                {days.map((d, i) => (
                  <th key={d} className={th}>
                    {d} {shortDate(week, i)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {linhas.map((r) => (
                <tr key={r.key} className="break-inside-avoid">
                  <td className={`${td} font-bold`}>
                    {r.name}
                    <span className="block font-normal text-[#475467]">{cargo(r.key)}</span>
                  </td>
                  {r.shifts.map((s, i) => (
                    <td key={i} className={`${td} ${s ? '' : 'bg-[#f4f6f8] text-[#475467]'}`}>
                      {s ? `${plainTime(s.start)}–${plainTime(s.end)}` : 'Folga'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="mt-5">
          <h2 className="text-base font-extrabold">Responsáveis por dia e turno</h2>
          <table className="mt-2 w-full border-collapse">
            <thead>
              <tr>
                <th className={th}>Dia</th>
                {turnos.map((t) => (
                  <th key={t.nome} className={th}>
                    {t.nome}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {longDays.map((dia, d) => (
                <tr key={dia} className="break-inside-avoid">
                  <td className={`${td} font-bold`}>
                    {dia}, {shortDate(week, d)}
                  </td>
                  {turnos.map((t) => {
                    const quem = linhas.flatMap((r) => {
                      const s = r.shifts[d]
                      return s && t.entra(s) ? [{ r, s }] : []
                    })
                    return (
                      <td key={t.nome} className={td}>
                        {quem.length
                          ? quem.map(({ r, s }) => (
                              <span key={r.key} className="block">
                                <strong>{r.name}</strong> · {s.role || cargo(r.key)} · {shiftTime(s)}
                              </span>
                            ))
                          : <span className="text-[#475467]">Ninguém escalado</span>}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="mt-5 break-inside-avoid">
          <h2 className="text-base font-extrabold">Carga horária (limite de 42 h e 2 folgas · EC 141)</h2>
          <table className="mt-2 w-full border-collapse">
            <thead>
              <tr>
                {['Pessoa', 'Horas na semana', 'Folgas', 'Situação'].map((h) => (
                  <th key={h} className={th}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {linhas.map((r) => {
                const h = total(r.shifts)
                const folgas = r.shifts.filter((s) => !s).length
                const ok = h <= 42 && folgas >= 2
                return (
                  <tr key={r.key}>
                    <td className={`${td} font-bold`}>{r.name}</td>
                    <td className={td}>{hours(h)}</td>
                    <td className={td}>{folgas}</td>
                    <td className={`${td} font-bold`}>{ok ? 'Dentro do limite' : 'Acima do limite: revisar'}</td>
                  </tr>
                )
              })}
              <tr className="font-extrabold">
                <td className={td}>Total da equipe</td>
                <td className={td}>{hours(totalHoras)}</td>
                <td className={td} colSpan={2}>
                  {linhas.length} pessoas
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        <section className="mt-5 break-inside-avoid">
          <h2 className="text-base font-extrabold">Lacunas de cobertura</h2>
          {lacunas.length ? (
            <ul className="mt-1 list-disc pl-5">
              {lacunas.map((c, i) => (
                <li key={i}>
                  {longDays[c.day]} {c.start}–{c.end} · {c.role}: faltam {hours(c.minimum)}-pessoa para o mínimo
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1">Nenhuma faixa abaixo do mínimo neste cenário.</p>
          )}
        </section>

        <section className="mt-5 break-inside-avoid">
          <h2 className="text-base font-extrabold">Regras aplicadas</h2>
          <ul className="mt-1 list-disc pl-5">
            {[...new Set(['EC141', ...recomendacao.regras, 'RN04', 'RN06', 'RN07', 'RN10'])].map((id) => (
              <li key={id}>
                <strong>{id}</strong> · {tituloRegra(id)}
              </li>
            ))}
          </ul>
        </section>

        <footer className="mt-6 flex justify-between border-t border-[#c9d2da] pt-2 text-[10px] text-[#475467]">
          <span>Encaixa · {unidade}</span>
          <span className="italic">{encaixaSlogan}</span>
        </footer>
      </article>
    </div>,
    alvo,
  )
}
