import {
  changesBetween,
  days,
  folgas,
  longDays,
  money,
  plainTime,
  shiftTime,
  shortDate,
  shortWeek,
} from './jornada'

export const phoneExample = '(61) 99999-9999'
export const whatsappOpened = 'WhatsApp aberto com a mensagem pronta'
export const encaixaSlogan = 'Quando a escala encaixa, tem dinheiro em caixa'
export const weeklyReport = [
  '*Encaixa · Relatório da semana* 📊',
  'Restaurante Vizinhança · 14 a 20/12',
  '',
  '✅ *Cenário publicado:* Reorganizar a equipe',
  '👥 *Cobertura:* almoço 100% · jantar 100%',
  '💰 *Custo semanal:* R$ 5.100 (+R$ 100)',
  '↔️ *Contratar custaria:* R$ 5.350',
  '🔔 *Pessoas avisadas:* 2',
  '',
  `_${encaixaSlogan}_`,
].join('\n')
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '')
/** Só usa o link quando ele abre no celular de quem recebe: https e fora de localhost. */
const linkPublico =
  /^https:\/\//.test(siteUrl) && !/localhost|127\.0\.0\.1/.test(siteUrl) ? siteUrl : ''
/** Nome da unidade como aparece para a equipe: sem o sufixo de demonstração. */
export const nomeExibicao = (unit: string) => {
  const nome = unit.replace(/\s*\(demonstra[çc][ãa]o\)\s*$/i, '').trim()
  return nome === 'Restaurante Encaixa' ? 'Restaurante Vizinhança' : nome || unit
}

export function phoneDigits(value: string) {
  const digits = value.replace(/\D/g, '')
  return (digits.length === 13 && digits.startsWith('55') ? digits.slice(2) : digits).slice(0, 11)
}

export function phoneMask(value: string) {
  if (!value) return ''
  if (value.length < 3) return `(${value}`
  return `(${value.slice(0, 2)}) ${value.slice(2, 7)}${value.length > 7 ? `-${value.slice(7)}` : ''}`
}

export const validPhone = (value: string) => /^[1-9]\d9\d{8}$/.test(value)
export const whatsappLink = (phone: string, message: string) =>
  validPhone(phone) && message ? `https://wa.me/55${phone}?text=${encodeURIComponent(message)}` : ''

export function workerNotice(
  person: ReturnType<typeof changesBetween>[number],
  week: string,
  unit: string,
) {
  const linhas = person.changes.map(({ day, before, after }) => {
    const quando = `• *${days[day]}, ${shortDate(week, day)}* · `
    if (!after) return `${quando}agora é folga`
    if (!before) return `${quando}${shiftTime(after)} _(novo)_`
    if (before.start !== after.start)
      return `${quando}entrada às ${plainTime(after.start)} _(antes ${plainTime(before.start)})_`
    return `${quando}${shiftTime(after)} _(antes ${shiftTime(before)})_`
  })
  const mudancas =
    linhas.length > 10 ? [...linhas.slice(0, 8), `+ ${linhas.length - 8} mudanças no app`] : linhas
  return [
    `*Encaixa · ${nomeExibicao(unit)}* 🧩`,
    `Olá, *${person.name.split(' ')[0]}*! Sua escala de *${shortWeek(week)}* foi publicada.`,
    '',
    '📅 *O que mudou para você*',
    ...mudancas,
    '',
    `🌴 *Suas folgas:* ${folgas(person.shifts) || 'nenhuma nesta semana'}`,
    '',
    linkPublico
      ? `Algo não funciona para você? Peça revisão em *Minha Jornada*: ${linkPublico}/minha-jornada`
      : 'Algo não funciona para você? Peça revisão pelo app Encaixa, em *Minha Jornada*.',
    '_Você não precisa explicar o motivo._',
  ].join('\n')
}

const servidorPadrao = process.env.NEXT_PUBLIC_WHATSAPP_URL || 'http://localhost:3001'
const chaveServidor = 'encaixa-whatsapp-url'
const chaveDestino = 'encaixa-whatsapp-destino'
const falhaServidor = 'Não foi possível falar com o servidor do WhatsApp'

export type StatusWhatsapp =
  | 'conectado'
  | 'aguardando_qr'
  | 'iniciando'
  | 'desconectado'
  | 'fora_do_ar'
type EstadoWhatsapp = { status: StatusWhatsapp; numeroConectado?: string | null }
type Mensagem = { nome: string; texto: string; numero?: string }
type ResultadoEnvio = {
  ok: boolean
  enviados: string[]
  erros: { nome: string; motivo: string }[]
  motivo?: string
}

export function getServidorWhatsapp() {
  if (typeof window === 'undefined') return servidorPadrao
  try {
    return localStorage.getItem(chaveServidor) || servidorPadrao
  } catch {
    return servidorPadrao
  }
}

export function setServidorWhatsapp(url: string) {
  const servidor = new URL(url.trim() || servidorPadrao)
  if (!['http:', 'https:'].includes(servidor.protocol) || servidor.username || servidor.password) {
    throw new Error('Informe uma URL HTTP ou HTTPS sem credenciais.')
  }
  const valor = servidor.origin
  if (typeof window !== 'undefined') localStorage.setItem(chaveServidor, valor)
  return valor
}

export function getDestinoWhatsapp() {
  if (typeof window === 'undefined') return ''
  try {
    const numero = localStorage.getItem(chaveDestino) || ''
    return validPhone(numero) ? numero : ''
  } catch {
    return ''
  }
}

export function setDestinoWhatsapp(numero: string) {
  if (typeof window !== 'undefined' && validPhone(numero))
    localStorage.setItem(chaveDestino, numero)
}

async function consultarWhatsapp<T extends { motivo?: string }>(
  rota: string,
  timeout: number,
  opcoes?: RequestInit,
): Promise<T> {
  const controlador = new AbortController()
  const timer = setTimeout(() => controlador.abort(), timeout)
  try {
    const servidor = getServidorWhatsapp().replace(/\/+$/, '')
    const resposta = await fetch(`${servidor}/api/whatsapp/${rota}`, {
      ...opcoes,
      cache: 'no-store',
      signal: controlador.signal,
    })
    const dados = (await resposta.json()) as T
    if (resposta.ok) return dados
    throw new Error(dados.motivo || falhaServidor)
  } catch (erro) {
    if (controlador.signal.aborted || erro instanceof TypeError || erro instanceof SyntaxError) {
      throw new Error(falhaServidor)
    }
    throw erro
  } finally {
    clearTimeout(timer)
  }
}

export async function statusWhatsapp(): Promise<EstadoWhatsapp> {
  try {
    const dados = await consultarWhatsapp<EstadoWhatsapp & { motivo?: string }>('status', 5000)
    if (['conectado', 'aguardando_qr', 'iniciando', 'desconectado'].includes(dados.status))
      return dados
  } catch {}
  return { status: 'fora_do_ar' }
}

export function qrWhatsapp() {
  return consultarWhatsapp<EstadoWhatsapp & { qrDataUrl: string | null; motivo?: string }>(
    'qr',
    5000,
  )
}

export function desconectarWhatsapp() {
  return consultarWhatsapp<{ ok: boolean; motivo?: string }>('desconectar', 5000, {
    method: 'POST',
  })
}

export async function enviarWhatsapp(
  numero: string,
  mensagens: Mensagem[],
): Promise<ResultadoEnvio> {
  try {
    return await consultarWhatsapp<ResultadoEnvio>('enviar', 20000, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ numero, mensagens }),
    })
  } catch (erro) {
    return {
      ok: false,
      enviados: [],
      erros: [],
      motivo: erro instanceof Error ? erro.message : falhaServidor,
    }
  }
}

export function relatorioSemanal(dados?: {
  unidade: string
  semana: string
  cenario: string
  custo: number | null
  base: number | null
  contratar: number | null
  cobertura: string
  nomes: string[]
}) {
  if (!dados) return weeklyReport
  const { unidade, semana, cenario, custo, base, contratar, cobertura, nomes } = dados
  const diferenca = custo !== null && base !== null ? custo - base : null
  const comparacao =
    diferenca === null
      ? 'diferença indisponível'
      : `${diferenca < 0 ? '−' : '+'}${money(Math.abs(diferenca))} em relação à base`
  return [
    '*Encaixa · Relatório da semana* 📊',
    `${nomeExibicao(unidade)} · ${shortWeek(semana)}`,
    '',
    `✅ *Cenário publicado:* ${cenario}`,
    `👥 *Cobertura:* ${cobertura}`,
    `💰 *Custo semanal:* ${custo === null ? 'indisponível' : money(custo)} (${comparacao})`,
    `↔️ *Contratar custaria:* ${contratar === null ? 'custo indisponível' : money(contratar)}`,
    `🔔 *Pessoas com horário alterado:* ${nomes.length}${nomes.length ? ' · ' + nomes.join(', ') : ''}`,
    '',
    `_${encaixaSlogan}_`,
  ].join('\n')
}
