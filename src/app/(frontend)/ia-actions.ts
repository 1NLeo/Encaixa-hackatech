'use server'

import { validWeek } from '@/lib/jornada'
import { contextoSemana } from '@/lib/ia/contexto'
import { gerarComGroq, numerosConferem } from '@/lib/ia/groq'
import { promptPergunta, promptRelatorio, promptSimulador } from '@/lib/ia/prompt'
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
