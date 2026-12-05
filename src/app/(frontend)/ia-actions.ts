'use server'

import { longDays, metrics, scenarios, validWeek, type Exception, type Workspace } from '@/lib/jornada'
import { contextoSemana } from '@/lib/ia/contexto'
import { gerarComGroq, gerarJsonComGroq, numerosConferem } from '@/lib/ia/groq'
import {
  promptExcecao,
  promptPergunta,
  promptRecomendacao,
  promptRelatorio,
  promptSimulador,
} from '@/lib/ia/prompt'
import { descreverExcecao, recomendacaoFixa, type Recomendacao } from '@/lib/ia/recomendacao'
import { recuperar } from '@/lib/ia/rag'
import { encaixaSlogan } from '@/lib/whatsapp'
import { getWorkspace } from './actions'

export type RespostaIA = {
  relatorio: string
  regras: string[]
  fonte: 'ia' | 'fixo'
  modelo?: string
}

/** Relatório inteligente: o gêmeo digital calcula, a IA (Groq + RAG) explica e recomenda. */
export async function perguntarCaca(
  week: string,
  modo: 'relatorio' | 'simulador' | 'pergunta',
  pergunta = '',
): Promise<RespostaIA> {
  const workspace = await getWorkspace()
  if (!workspace.ok || !validWeek(week) || !['relatorio', 'simulador', 'pergunta'].includes(modo))
    return { relatorio: '', regras: [], fonte: 'fixo' }
  const ctx = contextoSemana(workspace.state, week)
  const fixo: RespostaIA = {
    relatorio: modo === 'relatorio' ? ctx.fixo : '',
    regras: [],
    fonte: 'fixo',
  }
  const textoPergunta = String(pergunta).slice(0, 300).trim()
  if (modo === 'pergunta' && !textoPergunta) return fixo

  const trechos = recuperar(`${ctx.consulta} ${textoPergunta}`, 4, ['RN04', 'RN07', 'RN10'])
  const base = trechos.map((t) => `[${t.id}] ${t.titulo}: ${t.texto}`).join('\n')
  const usuario = `BASE (regras do Encaixa):\n${base}\n\nCONTEXTO DA SEMANA (simulação do gêmeo digital):\n${ctx.texto}${
    modo === 'pergunta' ? `\n\nPERGUNTA: ${textoPergunta}` : ''
  }`
  const sistema =
    modo === 'relatorio' ? promptRelatorio : modo === 'simulador' ? promptSimulador : promptPergunta
  const saida = await gerarComGroq(sistema, usuario)
  const limite = modo === 'relatorio' ? 900 : 600
  if (
    !saida ||
    saida.relatorio.length > limite ||
    !numerosConferem(saida.relatorio, `${usuario} ${encaixaSlogan} 6x1 5x2`)
  )
    return fixo
  const ids = new Set(trechos.map((t) => t.id))
  const regras = [
    ...new Set(
      [...saida.regras, ...(saida.relatorio.match(/\[([A-Z0-9.]+)\]/g) ?? [])]
        .map((r) => r.replace(/[[\]]/g, ''))
        .filter((r) => ids.has(r)),
    ),
  ]
  return { relatorio: saida.relatorio, regras, fonte: 'ia', modelo: saida.modelo }
}

const limparExcecao = (unit: Workspace, e?: Exception): Exception | undefined => {
  if (!e || typeof e !== 'object') return undefined
  const day = Number(e.day)
  if (!Number.isInteger(day) || day < 0 || day > 6) return undefined
  if (e.type === 'absence')
    return unit.people.some((p) => p.key === e.person)
      ? { type: 'absence', day, person: String(e.person) }
      : undefined
  if (e.type === 'peak')
    return { type: 'peak', day, extra: Math.min(5, Math.max(1, Math.round(Number(e.extra) || 1))) }
  if (e.type === 'holiday') return { type: 'holiday', day }
  return undefined
}

const frase = (v: unknown, max: number) =>
  typeof v === 'string'
    ? v
        .replace(/\s*\[[A-Z0-9.]+\]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, max)
    : ''

/** O Cacá recomenda um cenário: o gêmeo digital calcula, a IA escolhe e explica em tópicos. */
export async function recomendarCaca(week: string, excecao?: Exception): Promise<Recomendacao | null> {
  const workspace = await getWorkspace()
  if (!workspace.ok || !validWeek(week)) return null
  const unit = workspace.state
  const exception = limparExcecao(unit, excecao)
  const fixo = recomendacaoFixa(unit, week, exception)
  const ctx = contextoSemana(unit, week, exception)
  const trechos = recuperar(`${ctx.consulta} recomendar cenário`, 4, ['RN04', 'RN07', 'RN10'])
  const base = trechos.map((t) => `[${t.id}] ${t.titulo}: ${t.texto}`).join('\n')
  const usuario = `BASE (regras do Encaixa):\n${base}\n\nCONTEXTO DA SEMANA (simulação do gêmeo digital):\n${ctx.texto}`
  const saida = await gerarJsonComGroq(promptRecomendacao, usuario)
  if (!saida) return fixo
  const j = saida.json
  const cenario = scenarios.find((s) => s === j.cenario)
  const resumo = frase(j.resumo, 160)
  const motivos = (Array.isArray(j.motivos) ? j.motivos : [])
    .map((m) => frase(m, 160))
    .filter(Boolean)
    .slice(0, 3)
  let atencao = frase(j.atencao, 200)
  if (!cenario || !resumo || motivos.length < 2) return fixo
  const todo = [resumo, ...motivos, atencao].join(' ')
  if (!numerosConferem(todo, `${usuario} 6x1 5x2 42 40`)) return fixo
  const m = metrics(unit, week, cenario, exception)
  // Regra dura: se o cenário escolhido tem lacuna, o aviso tem que existir.
  if (m.minimum > 0 && !atencao) atencao = recomendacaoFixa(unit, week, exception).atencao ?? ''
  if (m.minimum > 0 && fixo.cenario !== cenario && metrics(unit, week, fixo.cenario, exception).minimum < m.minimum)
    return fixo
  const ids = new Set(trechos.map((t) => t.id))
  const regras = (Array.isArray(j.regras) ? j.regras : [])
    .map((r) => String(r).replace(/[[\]]/g, ''))
    .filter((r) => ids.has(r))
  return {
    cenario,
    resumo,
    motivos,
    atencao: atencao || undefined,
    regras: [...new Set(regras.length ? regras : fixo.regras)],
    fonte: 'ia',
    modelo: saida.modelo,
  }
}

const semAcento = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

const temNome = (texto: string, nome: string) =>
  ` ${texto.replace(/[^a-z]+/g, ' ')} `.includes(` ${semAcento(nome.split(' ')[0])} `)

const nomesDias = ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo']
const palavrasComuns = new Set(
  'a o as os e de da do na no em vai vao nao falta faltar pico feriado movimento sexta sabado domingo segunda terca quarta quinta noite almoco jantar hoje amanha semana dia lotar lotado evento'.split(
    ' ',
  ),
)
const diaAberto = (unit: Workspace, day: number) => !(unit.demo && day === 0)

/** Sem IA: entende frases simples como "Rafa falta sábado" ou "quinta é feriado". */
function interpretarSimples(unit: Workspace, texto: string): Exception | null {
  const t = semAcento(texto)
  const day = nomesDias.findIndex((d) => t.includes(d))
  if (day < 0) return null
  if (/feriado|fechad|nao abre|sem movimento/.test(t)) return { type: 'holiday', day }
  if (/pico|movimento|evento|lot|cheio|reserva|enche/.test(t)) return { type: 'peak', day, extra: 1 }
  const pessoa = unit.people.find((p) => temNome(t, p.name))
  if (pessoa) return { type: 'absence', day, person: pessoa.key }
  return null
}

export type Interpretacao =
  | { ok: true; exception: Exception; explicacao: string; fonte: 'ia' | 'fixo' }
  | { ok: false; motivo: string; opcoes?: string[] }

/** A IA só interpreta o texto livre numa exceção que o gêmeo digital já sabe aplicar. */
export async function interpretarExcecao(week: string, texto: string): Promise<Interpretacao> {
  const workspace = await getWorkspace()
  const pedido = String(texto ?? '').slice(0, 240).trim()
  if (!workspace.ok || !validWeek(week) || !pedido)
    return { ok: false, motivo: 'Escreva o que vai acontecer, por exemplo: "Rafa falta no sábado".' }
  const unit = workspace.state
  const nomes = unit.people.map((p) => p.name)
  const t = semAcento(pedido)

  // Checagens que dão um motivo claro antes de qualquer IA.
  const diaCitado = nomesDias.findIndex((d) => t.includes(d))
  if (diaCitado >= 0 && !diaAberto(unit, diaCitado) && !/feriado/.test(t))
    return {
      ok: false,
      motivo: `A ${longDays[diaCitado].toLowerCase()} está fechada nesta unidade. Escolha um dia com expediente.`,
    }
  const conhecido = unit.people.some((p) => temNome(t, p.name))
  const candidato = pedido
    .split(/[^A-Za-zÀ-ÿ]+/)
    .find((w) => /^[A-ZÀ-Ý][a-zà-ÿ]{2,}$/.test(w) && !palavrasComuns.has(semAcento(w)))
  if (!conhecido && candidato && /falt|ausen|nao vem|nao vai|folga|atestado|doente|viag/.test(t))
    return {
      ok: false,
      motivo: `Não achei "${candidato}" na equipe desta unidade. Pessoas cadastradas: ${nomes.join(', ')}.`,
      opcoes: nomes.slice(0, 12),
    }

  const pessoas = unit.people.map((p) => `${p.key}: ${p.name} (${p.role})`).join('\n')
  const saida = await gerarJsonComGroq(promptExcecao, `PESSOAS (chave: nome):\n${pessoas}\n\nPEDIDO: ${pedido}`)
  let exception: Exception | undefined
  let fonte: 'ia' | 'fixo' = 'ia'
  let rejeicao = ''
  if (saida) {
    const j = saida.json
    const tipo = { ausencia: 'absence', pico: 'peak', feriado: 'holiday' }[String(j.tipo)] as
      | Exception['type']
      | undefined
    if (!tipo) rejeicao = 'O Cacá não entendeu o tipo de situação.'
    else {
      exception = limparExcecao(unit, {
        type: tipo,
        day: Number(j.dia),
        person: String(j.pessoa ?? ''),
        extra: Number(j.delta) || 1,
      })
      if (!exception)
        rejeicao =
          tipo === 'absence'
            ? `O Cacá não identificou a pessoa. Pessoas cadastradas: ${nomes.join(', ')}.`
            : 'O Cacá não identificou o dia.'
      else if (exception.type !== 'holiday' && !diaAberto(unit, exception.day)) {
        rejeicao = `A ${longDays[exception.day].toLowerCase()} está fechada nesta unidade.`
        exception = undefined
      }
    }
    console.info(`Encaixa IA: interpretação de exceção com ${saida.modelo}: ${exception ? 'aceita' : 'rejeitada'}.`)
  }
  if (!exception) {
    const simples = interpretarSimples(unit, pedido)
    if (simples && (simples.type === 'holiday' || diaAberto(unit, simples.day))) {
      exception = simples
      fonte = 'fixo'
    }
  }
  if (!exception)
    return {
      ok: false,
      motivo:
        rejeicao ||
        `Não entendi com segurança. Diga a pessoa e o dia, por exemplo: "${nomes[0] ?? 'Rafa'} falta no sábado" ou "quinta é feriado".`,
      opcoes: rejeicao.includes('Pessoas cadastradas') ? nomes.slice(0, 12) : undefined,
    }
  return { ok: true, exception, explicacao: `Entendi: ${descreverExcecao(unit, exception)}.`, fonte }
}
