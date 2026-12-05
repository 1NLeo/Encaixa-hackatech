import { baseEncaixa, type Trecho } from './base-encaixa'

// BM25 em memória: a base é pequena, então não precisa de embeddings nem banco vetorial.
const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const parada = new Set(
  'a o e de da do das dos em no na nos nas um uma para por com sem que se ou ao os as mais menos so ser como pela pelo'.split(' '),
)
const termos = (s: string) =>
  semAcento(s)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1 && !parada.has(t))

const docs = baseEncaixa.map((t) => ({ trecho: t, termos: termos(`${t.titulo} ${t.texto}`) }))
const mediaTamanho = docs.reduce((n, d) => n + d.termos.length, 0) / docs.length
const df = new Map<string, number>()
for (const d of docs) for (const t of new Set(d.termos)) df.set(t, (df.get(t) ?? 0) + 1)

function bm25(consulta: string[], doc: string[], k1 = 1.4, b = 0.75) {
  let score = 0
  for (const t of new Set(consulta)) {
    const f = doc.filter((x) => x === t).length
    if (!f) continue
    const n = df.get(t) ?? 0
    const idf = Math.log(1 + (docs.length - n + 0.5) / (n + 0.5))
    score += (idf * f * (k1 + 1)) / (f + k1 * (1 - b + (b * doc.length) / mediaTamanho))
  }
  return score
}

/** Recupera os k trechos mais relevantes, sempre incluindo os ids obrigatórios. */
export function recuperar(consulta: string, k = 4, sempre: string[] = ['RN07', 'RN10']): Trecho[] {
  const q = termos(consulta)
  const melhores = docs
    .map((d) => ({ d, s: bm25(q, d.termos) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, k)
    .map(({ d }) => d.trecho)
  for (const id of sempre) {
    const t = baseEncaixa.find((x) => x.id === id)
    if (t && !melhores.includes(t)) melhores.push(t)
  }
  return melhores
}
