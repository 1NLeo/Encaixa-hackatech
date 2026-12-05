'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import {
  changesBetween,
  latest,
  longDays,
  metrics,
  rowError,
  sameShift,
  scenarioLabels,
  scenarios,
  shortDate,
  shortWeek,
  labelList,
  weekLabel,
  type Review,
  type Scenario,
} from '@/lib/jornada'
import {
  encaixaSlogan,
  enviarWhatsapp,
  getDestinoWhatsapp,
  relatorioSemanal,
  phoneDigits,
  phoneExample,
  phoneMask,
  validPhone,
  whatsappLink,
  whatsappOpened,
  workerNotice,
} from '@/lib/whatsapp'
import {
  Avatar,
  Empty,
  Field,
  Icon,
  Input,
  SectionTitle,
  Select,
  Title,
  inputClass,
  panel,
  primary as primaryButton,
  secondary as secondaryButton,
  tag,
} from './ui'
import { Modal, SaveForm, WeekPicker, useWorkspace } from './workspace'
import { perguntarCaca, type RespostaIA } from './ia-actions'

const primary = `${primaryButton} min-h-11!`
const secondary = `${secondaryButton} min-h-11!`

const openReview = (r: Review) => ['pending', 'sent', 'reviewing'].includes(r.status)
export const reviewStatus = (r: Review) =>
  r.status === 'pending'
    ? 'Pendente'
    : r.status === 'sent'
      ? 'Enviado'
      : r.status === 'reviewing'
        ? 'Em análise'
        : 'Respondido'

export function Publication() {
  const {
    state,
    week,
    scenario,
    publicationChoice,
    setPublicationChoice,
    setScenario,
    busy,
    mutate,
    notify,
    whatsapp,
  } = useWorkspace()
  const mode = publicationChoice ?? (scenario === 'base' ? 'reorganized' : scenario)
  const [modal, setModal] = useState<'publish' | 'history' | 'copy' | null>(null)
  const [resolve, setResolve] = useState<{
    review: Review
    decision: 'approved' | 'answered'
  } | null>(null)
  const [recipient, setRecipient] = useState('')
  const [phone, setPhone] = useState('')
  const [phoneTouched, setPhoneTouched] = useState(false)
  const phoneInput = useRef<HTMLInputElement>(null)
  const [copy, setCopy] = useState('')
  const [reportPhone, setReportPhone] = useState('')
  const [sending, setSending] = useState<'notice' | 'report' | null>(null)
  const inFlight = useRef(false)
  const [noticeResult, setNoticeResult] = useState<{ key: string; text: string }>()
  const [reportResult, setReportResult] = useState<{ key: string; text: string }>()
  const [copyText, setCopyText] = useState('')
  const [ia, setIa] = useState<(RespostaIA & { key: string }) | null>(null)
  const [gerando, setGerando] = useState(false)
  useEffect(() => {
    const destino = getDestinoWhatsapp()
    setPhone(destino)
    setReportPhone(destino)
  }, [])
  const calc = state ? metrics(state, week, mode) : null
  const pub = state ? latest(state, week) : undefined
  const compare = pub?.rows ?? []
  const same = !!(
    pub &&
    calc &&
    calc.rows.length === pub.rows.length &&
    calc.rows.every((r) =>
      pub.rows.some(
        (old) =>
          old.key === r.key &&
          old.name === r.name &&
          r.shifts.every((s, i) => sameShift(s, old.shifts[i])),
      ),
    )
  )
  const done = same && !!pub
  const changes =
    done && pub ? changesBetween(pub.rows, pub.previous) : changesBetween(calc?.rows ?? [], compare)
  const selected = changes.find((r) => r.key === recipient) ?? changes[0]
  const message = selected && state ? workerNotice(selected, week, state.name) : ''
  const reviews = state?.reviews.filter((r) => r.week === week) ?? []
  const pending = reviews.filter(openReview).length
  const error =
    state && calc
      ? !calc.rows.length
        ? 'Adicione profissionais na tela Equipe.'
        : calc.rows.map((r) => rowError(r, r.shifts, week, state, true)).find(Boolean)
      : undefined
  const coverageGaps = calc?.cov.filter((entry) => entry.minimum > 0) ?? []
  const valid = validPhone(phone)
  const needsPhoneFix = phoneTouched && !valid
  const link = done ? whatsappLink(phone, message) : ''
  function focusPhone() {
    setPhoneTouched(true)
    phoneInput.current?.focus()
  }

  const conectado = whatsapp.status === 'conectado'
  const resultKey = `${week}:${pub?.version}`
  const relatorio =
    done && pub && state
      ? (() => {
          const publicado = metrics(state, week, pub.scenario)
          const atendidas = publicado.cov.filter((faixa) => faixa.minimum === 0).length
          return relatorioSemanal({
            unidade: state.name,
            semana: week,
            cenario: scenarioLabels[pub.scenario],
            custo: publicado.totalCost,
            base: metrics(state, week, 'base').totalCost,
            contratar: metrics(state, week, 'hire').totalCost,
            cobertura: publicado.cov.length
              ? `${atendidas}/${publicado.cov.length} faixas com o mínimo atendido`
              : 'sem faixas cadastradas',
            nomes: changes.map((p) => p.name),
          })
        })()
      : ''
  const iaAtual = ia?.key === resultKey ? ia : null
  const textoRelatorio = iaAtual?.relatorio || relatorio
  const reportLink = whatsappLink(reportPhone, textoRelatorio)
  async function gerarIa() {
    if (gerando) return
    setGerando(true)
    try {
      const r = await perguntarCaca(week, 'relatorio')
      setIa({ ...r, key: resultKey, relatorio: r.relatorio || relatorio })
      notify(
        r.fonte === 'ia'
          ? 'Relatório gerado pelo Cacá. Revise antes de enviar.'
          : 'IA indisponível agora. Usei o relatório padrão.',
      )
    } catch {
      notify('IA indisponível agora. Usei o relatório padrão.')
    } finally {
      setGerando(false)
    }
  }

  async function send(tipo: 'notice' | 'report') {
    const numero = tipo === 'notice' ? phone : reportPhone
    if (!state || !done || !pub || !conectado || !validPhone(numero) || inFlight.current) return
    const mensagens =
      tipo === 'notice'
        ? changes.map((p) => ({ nome: p.name, texto: workerNotice(p, week, state.name) }))
        : [{ nome: 'Relatório', texto: textoRelatorio }]
    if (!mensagens.length) return
    const setResultado = tipo === 'notice' ? setNoticeResult : setReportResult
    inFlight.current = true
    setSending(tipo)
    setResultado(undefined)
    try {
      const { ok, enviados, erros, motivo } = await enviarWhatsapp(numero, mensagens)
      const sucesso = enviados.length
        ? tipo === 'notice'
          ? `Aviso enviado: ${enviados.map((nome) => nome + ' ✓').join(', ')}`
          : 'Relatório enviado ✓'
        : ''
      const falhas = erros.map(({ nome, motivo }) => `${nome}: ${motivo}`)
      const texto =
        [sucesso, motivo, ...falhas].filter(Boolean).join(' · ') ||
        (ok ? 'Nenhum envio foi confirmado.' : 'Não foi possível enviar pelo WhatsApp.')
      setResultado({ key: resultKey, text: texto })
      notify(texto)
    } finally {
      inFlight.current = false
      setSending(null)
    }
  }

  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto)
      notify('Mensagem copiada.')
      setCopy('Mensagem copiada.')
    } catch {
      setCopyText(texto)
      setModal('copy')
    }
  }

  const upcoming = (pub?.version ?? 0) + 1
  return (
    <>
      <Title
        title="Publicação da Grade"
        subtitle="Confira a escala e avise quem teve o horário alterado."
      >
        <WeekPicker />
      </Title>
      {done && pub && (
        <div className="mb-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <section
            role="status"
            className="relative flex items-center gap-5 overflow-hidden rounded-2xl bg-[#e9f8f3] p-6"
          >
            <Image
              src="/encaixa-mascote.webp"
              alt="Cacá comemorando a publicação"
              width={405}
              height={545}
              className="h-[120px] w-auto shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-sm font-bold text-teal">
                <Icon name="check" size={17} /> Versão {pub.version} publicada às{' '}
                {new Date(pub.at).toLocaleTimeString('pt-BR', {
                  timeZone: 'America/Sao_Paulo',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
              <h2 className="mt-2 text-2xl leading-tight font-extrabold tracking-[-0.02em]">
                {encaixaSlogan}
              </h2>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/minha-jornada" className={secondary}>
                  Ver Minha Jornada <Icon name="arrow" size={16} />
                </Link>
                {link ? (
                  <a
                    className={secondary}
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => notify(whatsappOpened)}
                  >
                    <Icon name="whatsapp" size={18} /> Abrir WhatsApp{' '}
                    <Icon name="arrowUp" size={14} />
                  </a>
                ) : (
                  <button
                    type="button"
                    className={secondary}
                    disabled={!message}
                    onClick={focusPhone}
                  >
                    <Icon name="whatsapp" size={18} /> Abrir WhatsApp
                  </button>
                )}
              </div>
            </div>
          </section>
          <section className={`${panel} p-6`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold tracking-[-0.02em]">Relatório da semana</h2>
                <p className="mt-1 text-sm text-muted">
                  O Cacá resume a escala publicada para o dono, pelo WhatsApp.
                </p>
              </div>
              <button
                type="button"
                className={secondary}
                disabled={gerando}
                onClick={gerarIa}
              >
                <Icon name="spark" size={16} className="text-[#b47809]" />
                {gerando ? 'O Cacá está analisando a semana…' : 'Gerar com o Cacá (IA)'}
              </button>
            </div>
            {iaAtual && (
              <div className="mt-4">
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  <span className={`${tag} bg-[#fff4d4] text-ink`}>
                    <Icon name="spark" size={13} />
                    {iaAtual.fonte === 'ia'
                      ? 'Gerado por IA · revise antes de enviar'
                      : 'Relatório padrão (IA indisponível)'}
                  </span>
                  {iaAtual.regras.map((r) => (
                    <span key={r} className={`${tag} bg-[#e7f5f1] text-teal`}>
                      {r}
                    </span>
                  ))}
                </div>
                <label className="sr-only" htmlFor="relatorio-ia">
                  Prévia do relatório
                </label>
                <textarea
                  id="relatorio-ia"
                  className={`${inputClass} min-h-64 leading-relaxed`}
                  value={iaAtual.relatorio}
                  onChange={(e) => setIa({ ...iaAtual, relatorio: e.target.value })}
                />
              </div>
            )}
            <div className="mt-4 flex flex-wrap items-end gap-2">
              <Field label="Número que recebe o relatório (com DDD)" className="min-w-56 flex-1">
                <Input
                  className="min-h-11!"
                  type="tel"
                  value={phoneMask(reportPhone)}
                  placeholder={phoneExample}
                  onChange={(e) => setReportPhone(phoneDigits(e.target.value))}
                />
              </Field>
              <button
                type="button"
                className={primary}
                data-presentation-primary
                disabled={!conectado || !reportLink || !!sending}
                onClick={() => send('report')}
              >
                <Icon name="whatsapp" size={18} />
                {sending === 'report' ? 'Enviando…' : 'Enviar relatório'}
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {reportLink && (
                <a
                  className={`${secondary} border-0 px-2 text-teal`}
                  href={reportLink}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Abrir no WhatsApp
                </a>
              )}
              <button
                type="button"
                className={`${secondary} border-0 px-2 text-teal`}
                onClick={() => copiar(textoRelatorio)}
              >
                <Icon name="copy" size={15} /> Copiar mensagem
              </button>
            </div>
            {reportResult?.key === resultKey && (
              <p role="status" className="mt-2 text-sm font-bold">
                {reportResult.text}
              </p>
            )}
          </section>
        </div>
      )}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e8eef2] bg-white px-5 py-4 sm:px-6">
        <SectionTitle
          icon="layers"
          title={done ? 'Grade atual publicada' : 'Próxima publicação'}
          subtitle={
            pub
              ? `Versão ${pub.version} vigente · ${pub.by}`
              : 'A equipe só vê a nova escala depois da aprovação.'
          }
        />
        <div className="flex flex-wrap items-end gap-2">
          {pub && (
            <button type="button" className={secondary} onClick={() => setModal('history')}>
              Histórico
            </button>
          )}
          <Field label="Cenário para publicar">
            <Select
              value={mode}
              onChange={(e) => {
                const next = e.target.value as Scenario
                setPublicationChoice(next)
                setScenario(next)
                setCopy('')
              }}
            >
              {scenarios.map((s) => (
                <option value={s} key={s}>
                  {scenarioLabels[s]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </div>
      {error && (
        <p
          role="status"
          className="mb-4 flex items-center gap-2 rounded-lg bg-[#fff1ef] p-3 text-xs font-bold text-[#B42318]"
        >
          <Icon name="close" size={16} />
          {error}
        </p>
      )}
      {!same && coverageGaps.length > 0 && (
        <div
          role="status"
          className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950"
        >
          <p className="flex items-center gap-2 font-extrabold">
            <Icon name="warning" size={16} /> Há faixas abaixo da cobertura mínima. Você pode
            publicar a escala.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {coverageGaps.map((entry, index) => (
              <li key={index}>
                {longDays[entry.day]}, {entry.start}–{entry.end} · {entry.role} · mínimo de{' '}
                {entry.min}, menor cobertura de {entry.floor}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <section className={`${panel} p-4 sm:p-5`}>
          <SectionTitle
            icon="whatsapp"
            title="Aviso pelo WhatsApp"
            subtitle="Avise quem recebeu turnos novos ou alterados"
          />
          <p className="mt-4 text-sm font-bold">
            Quem será avisado:{' '}
            <span className="font-extrabold text-teal">
              {changes.length ? labelList(changes.map((p) => p.name)) : 'ninguém'}
            </span>
          </p>
          <div
            className="my-2 flex flex-wrap gap-2"
            role="group"
            aria-label="Escolher a mensagem por pessoa"
          >
            {changes.map((p) => (
              <button
                key={p.key}
                type="button"
                aria-pressed={selected?.key === p.key}
                onClick={() => {
                  setRecipient(p.key)
                  setCopy('')
                }}
                className={selected?.key === p.key ? primary : secondary}
              >
                <Icon name="user" size={14} />
                {p.name}
              </button>
            ))}
          </div>
          <div className="my-5 rounded-2xl bg-[#eef6f2] p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-extrabold text-[#235948]">
              <Icon name="message" size={17} /> Prévia da mensagem{' '}
              <span className={`${tag} ml-auto bg-white text-teal`}>
                {done && pub ? `Versão ${pub.version}` : 'Prévia'}
              </span>
            </div>
            <p className="rounded-[4px_16px_16px_16px] bg-white px-4 py-3 text-sm leading-relaxed text-ink shadow-[0_1px_2px_#1e2a4a14]">
              {message || 'Nenhum turno novo ou alterado para avisar.'}
            </p>
          </div>
          <Field label="Número de WhatsApp para o aviso (com DDD)">
            <Input
              className="min-h-11!"
              ref={phoneInput}
              type="tel"
              inputMode="tel"
              value={phoneMask(phone)}
              placeholder={phoneExample}
              autoComplete="off"
              aria-invalid={needsPhoneFix}
              aria-describedby="phone-instruction"
              onChange={(e) => setPhone(phoneDigits(e.target.value))}
              onBlur={() => {
                if (phone) setPhoneTouched(true)
              }}
            />
          </Field>
          <p
            id="phone-instruction"
            className={`mt-1.5 text-xs ${needsPhoneFix ? 'font-bold text-[#B42318]' : 'text-muted'}`}
          >
            {needsPhoneFix
              ? 'Digite 11 dígitos: 2 do DDD e 9 do celular, começando com 9.'
              : 'Na demonstração, todos os avisos vão para este número (por exemplo, o do jurado). O número não é salvo.'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {done && pub && valid && conectado && changes.length > 0 && (
              <button
                type="button"
                className={primary}
                disabled={!!sending}
                onClick={() => send('notice')}
              >
                <Icon name="whatsapp" size={18} />
                {sending === 'notice'
                  ? 'Enviando…'
                  : `Enviar aviso para ${changes.length} ${changes.length === 1 ? 'pessoa' : 'pessoas'}`}
              </button>
            )}
            {!done && (
              <button
                type="button"
                className={primary}
                data-presentation-primary
                disabled={!calc || busy || !!error || same}
                onClick={() => setModal('publish')}
              >
                <Icon name="check" size={16} /> Aprovar e publicar
              </button>
            )}
            <button
              type="button"
              className={secondary}
              disabled={!message}
              onClick={() => copiar(message)}
            >
              <Icon name="copy" size={16} /> Copiar mensagem
            </button>
          </div>
          {noticeResult?.key === resultKey && (
            <p role="status" className="mt-2 text-sm font-bold">
              {noticeResult.text}
            </p>
          )}
          {copy && (
            <p className="mt-2 text-xs font-bold text-teal" role="status">
              {copy}
            </p>
          )}
        </section>
        <section className={`${panel} p-4 sm:p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SectionTitle
              icon="users"
              title="Pedidos de revisão"
              subtitle="Veja o que precisa funcionar melhor para a equipe."
            />
            <span className={`${tag} bg-[#FFC93C] text-ink`}>
              <Icon name="clock" size={13} />
              {pending} {pending === 1 ? 'pendente' : 'pendentes'}
            </span>
          </div>
          <div className="mt-4 space-y-3">
            {!reviews.length && (
              <Empty
                title="Nenhum pedido nesta semana"
                text="Os pedidos feitos em Minha Jornada aparecem aqui."
                icon="message"
              />
            )}
            {reviews.map((r) => (
              <article key={r.key} className="rounded-2xl bg-[#f5f8fa] p-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Avatar
                    name={r.name}
                    color={state?.people.find((p) => p.key === r.person)?.color ?? 0}
                  />
                  <div className="flex-1">
                    <h3 className="text-sm font-extrabold">{r.name}</h3>
                    <p className="text-xs font-semibold text-muted">
                      {longDays[r.day]} {shortDate(week, r.day)}
                    </p>
                  </div>
                  <span
                    className={`${tag} ${openReview(r) ? 'bg-[#FFC93C] text-ink' : 'bg-[#e4f4ed] text-[#185744]'}`}
                  >
                    <Icon name={openReview(r) ? 'clock' : 'check'} size={13} />
                    {reviewStatus(r)}
                  </span>
                </div>
                <p className="my-3 rounded-lg bg-canvas p-3 text-[13px] text-ink">{r.message}</p>
                {openReview(r) ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      className={primary}
                      onClick={() => setResolve({ review: r, decision: 'approved' })}
                    >
                      <Icon name="check" size={15} /> Aceitar
                    </button>
                    <button
                      className={secondary}
                      onClick={() => setResolve({ review: r, decision: 'answered' })}
                    >
                      <Icon name="message" size={15} /> Responder
                    </button>
                    {r.status === 'sent' && (
                      <button
                        className={secondary}
                        disabled={busy}
                        onClick={() => {
                          const f = new FormData()
                          f.set('op', 'resolve')
                          f.set('scenario', mode)
                          f.set('review', r.key)
                          f.set('resolution', 'reviewing')
                          mutate(f, 'Pedido marcado como em análise.')
                        }}
                      >
                        Iniciar análise
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="text-xs font-bold text-muted">{r.response}</p>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>
      {modal === 'publish' && (
        <Modal
          title={`Publicar a versão ${upcoming} da semana ${shortWeek(week)}?`}
          close={() => setModal(null)}
        >
          <SaveForm
            op="publish"
            params={{ scenario: mode }}
            close={() => setModal(null)}
            success="Grade publicada. Os avisos estão prontos."
            label="Confirmar publicação"
          >
            {coverageGaps.length > 0 && (
              <p className="rounded-lg bg-amber-50 p-3 text-sm font-bold text-amber-950">
                Esta versão será publicada com horários abaixo da cobertura mínima.
              </p>
            )}
            <p className="text-sm font-extrabold">
              {changes.length === 1
                ? '1 pessoa será avisada.'
                : `${changes.length} pessoas serão avisadas.`}
            </p>
            <p className="text-sm text-muted">Confira a prévia antes de enviar os avisos.</p>
          </SaveForm>
        </Modal>
      )}
      {modal === 'history' && (
        <Modal
          title="Histórico de publicação"
          subtitle={weekLabel(week)}
          close={() => setModal(null)}
        >
          <ul className="divide-y divide-line">
            {state?.publications
              .filter((p) => p.week === week)
              .map((p) => (
                <li key={p.version} className="py-3 text-sm">
                  <p className="font-extrabold">
                    Versão {p.version} · {scenarioLabels[p.scenario]}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {p.by} ·{' '}
                    {new Date(p.at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
                  </p>
                </li>
              ))}
          </ul>
        </Modal>
      )}
      {modal === 'copy' && (
        <Modal title="Copiar mensagem" close={() => setModal(null)}>
          <Field label="Selecione e copie a mensagem">
            <textarea className={inputClass} readOnly value={copyText} rows={8} />
          </Field>
        </Modal>
      )}
      {resolve && (
        <Modal
          title={resolve.decision === 'approved' ? 'Aceitar pedido' : 'Responder ao pedido'}
          subtitle={`${resolve.review.name} · ${longDays[resolve.review.day]} ${shortDate(week, resolve.review.day)}`}
          close={() => setResolve(null)}
        >
          <SaveForm
            op="resolve"
            params={{ review: resolve.review.key, resolution: resolve.decision, scenario: mode }}
            close={() => setResolve(null)}
            success="Resposta registrada em Minha Jornada."
            label={resolve.decision === 'approved' ? 'Confirmar aceite' : 'Enviar resposta'}
          >
            <p className="text-sm text-muted">{resolve.review.message}</p>
            <Field label={resolve.decision === 'approved' ? 'Resposta (opcional)' : 'Sua resposta'}>
              <textarea
                className={inputClass}
                name="response"
                maxLength={280}
                rows={3}
                required={resolve.decision === 'answered'}
              />
            </Field>
          </SaveForm>
        </Modal>
      )}
    </>
  )
}
