import 'server-only'

const url = 'https://api.groq.com/openai/v1/chat/completions'
type Saida = { relatorio: string; regras: string[] }

async function chamarJson(modelo: string, sistema: string, usuario: string): Promise<Record<string, unknown> | null> {
  const chave = process.env.GROQ_API_KEY?.trim()
  if (!chave) return null
  const resposta = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: modelo,
      temperature: 0.2,
      max_completion_tokens: 1500,
      ...(modelo.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: sistema },
        { role: 'user', content: usuario },
      ],
    }),
    signal: AbortSignal.timeout(12_000),
  })
  if (!resposta.ok) {
    console.error(`Encaixa IA: a Groq respondeu ${resposta.status} para ${modelo}.`)
    return null
  }
  console.info(`Encaixa IA: Groq ${resposta.status} com ${modelo}.`)
  const dados = (await resposta.json()) as { choices?: { message?: { content?: string } }[] }
  const conteudo = dados.choices?.[0]?.message?.content
  if (!conteudo) return null
  const json = JSON.parse(conteudo) as unknown
  return json && typeof json === 'object' ? (json as Record<string, unknown>) : null
}

async function chamar(modelo: string, sistema: string, usuario: string): Promise<Saida | null> {
  const json = (await chamarJson(modelo, sistema, usuario)) as Partial<Saida> | null
  if (!json) return null
  if (typeof json.relatorio !== 'string' || !json.relatorio.trim()) return null
  return {
    relatorio: json.relatorio.trim(),
    regras: Array.isArray(json.regras) ? json.regras.filter((r) => typeof r === 'string').slice(0, 8) : [],
  }
}

/** Tenta o modelo principal e depois o reserva. Nunca lança erro. */
export async function gerarComGroq(sistema: string, usuario: string) {
  const modelos = [
    process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b',
    process.env.GROQ_MODEL_FALLBACK?.trim() || 'openai/gpt-oss-20b',
  ]
  for (const modelo of modelos) {
    try {
      const saida = await chamar(modelo, sistema, usuario)
      if (saida) return { ...saida, modelo }
    } catch {
      console.error(`Encaixa IA: falha ou tempo esgotado com ${modelo}.`)
    }
  }
  return null
}

/** Igual a gerarComGroq, mas devolve o JSON cru para quem valida o próprio formato. */
export async function gerarJsonComGroq(sistema: string, usuario: string) {
  const modelos = [
    process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b',
    process.env.GROQ_MODEL_FALLBACK?.trim() || 'openai/gpt-oss-20b',
  ]
  for (const modelo of modelos) {
    try {
      const json = await chamarJson(modelo, sistema, usuario)
      if (json) return { json, modelo }
    } catch {
      console.error(`Encaixa IA: falha ou tempo esgotado com ${modelo}.`)
    }
  }
  return null
}

/** Confere se todo número citado pela IA existe no contexto (evita valores inventados). */
export function numerosConferem(texto: string, permitido: string) {
  const norm = (n: string) => n.replace(/\./g, '').replace(',', '.').replace(/\.0+$/, '')
  const ok = new Set((permitido.match(/\d+(?:[.,]\d+)*/g) ?? []).map(norm))
  const semRegras = texto.replace(/\[[^\]]*\]/g, '')
  return (semRegras.match(/\d+(?:[.,]\d+)*/g) ?? []).every((n) => {
    const v = norm(n)
    return ok.has(v) || Number(v) <= 10
  })
}
