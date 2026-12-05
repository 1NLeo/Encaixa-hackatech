'use client'

import { useId, useState } from 'react'
import type { Person } from '@/lib/jornada'
import { phoneDigits, phoneExample, phoneMask, validPhone } from '@/lib/whatsapp'
import { Icon, inputClass } from './ui'

export type Contato = { nome: string; numero: string }

/** Contatos para sugestão: pessoas da equipe que têm WhatsApp cadastrado. */
export const contatosDaEquipe = (people: Person[] = []): Contato[] =>
  people.flatMap((p) => (p.whatsapp && validPhone(p.whatsapp) ? [{ nome: p.name, numero: p.whatsapp }] : []))

const semAcento = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

/**
 * Campo de telefone com máscara e sugestões (combobox acessível).
 * Ao digitar 3+ dígitos ou parte de um nome, sugere contatos que batem.
 */
export function PhoneField({
  label,
  value,
  onChange,
  contatos,
  name,
  help,
  error,
  className = '',
  inputRef,
}: {
  label: string
  value: string
  onChange: (digits: string) => void
  contatos: Contato[]
  name?: string
  help?: string
  error?: string
  className?: string
  inputRef?: React.Ref<HTMLInputElement>
}) {
  const id = useId()
  const [texto, setTexto] = useState<string | null>(null)
  const [aberto, setAberto] = useState(false)
  const [ativo, setAtivo] = useState(0)
  const mostrado = texto ?? phoneMask(value)
  const busca = (texto ?? value).trim()
  const digitos = texto ? '' : value
  const sugestoes =
    busca && (digitos.length >= 3 || /[a-zà-ú]/i.test(busca))
      ? contatos
          .filter((c) =>
            digitos.length >= 3
              ? c.numero.includes(digitos)
              : semAcento(c.nome).includes(semAcento(busca)),
          )
          .filter((c) => c.numero !== value)
          .slice(0, 5)
      : []
  const lista = aberto && sugestoes.length > 0
  function escolher(c: Contato) {
    onChange(c.numero)
    setTexto(null)
    setAberto(false)
  }
  return (
    <div className={`relative flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-xs font-bold text-ink">
        {label}
      </label>
      <input
        id={id}
        ref={inputRef}
        name={name}
        type="text"
        inputMode="tel"
        autoComplete="off"
        role="combobox"
        aria-expanded={lista}
        aria-controls={`${id}-lista`}
        aria-autocomplete="list"
        aria-activedescendant={lista ? `${id}-op-${ativo}` : undefined}
        aria-invalid={!!error || undefined}
        aria-describedby={help || error ? `${id}-ajuda` : undefined}
        className={`${inputClass} ${error ? 'border-[#B42318]' : ''}`}
        placeholder={`${phoneExample} ou nome`}
        value={mostrado}
        onFocus={() => setAberto(true)}
        onBlur={() => {
          setTimeout(() => setAberto(false), 120)
          setTexto(null)
        }}
        onChange={(e) => {
          const v = e.target.value
          setAberto(true)
          setAtivo(0)
          if (/[a-zà-ú]/i.test(v)) {
            setTexto(v)
          } else {
            setTexto(null)
            onChange(phoneDigits(v))
          }
        }}
        onKeyDown={(e) => {
          if (!lista) return
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setAtivo((a) => (a + 1) % sugestoes.length)
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setAtivo((a) => (a - 1 + sugestoes.length) % sugestoes.length)
          } else if (e.key === 'Enter') {
            e.preventDefault()
            escolher(sugestoes[ativo])
          } else if (e.key === 'Escape') {
            setAberto(false)
          }
        }}
      />
      {lista && (
        <ul
          id={`${id}-lista`}
          role="listbox"
          aria-label="Contatos sugeridos"
          className="absolute top-full z-20 mt-1 w-full overflow-hidden rounded-xl border border-line bg-white py-1 shadow-lg"
        >
          {sugestoes.map((c, i) => (
            <li
              key={c.nome + c.numero}
              id={`${id}-op-${i}`}
              role="option"
              aria-selected={i === ativo}
              onMouseDown={(e) => {
                e.preventDefault()
                escolher(c)
              }}
              className={`flex min-h-11 cursor-pointer items-center gap-2 px-3 text-sm ${i === ativo ? 'bg-[#e7f5f1]' : ''}`}
            >
              <Icon name="whatsapp" size={16} className="text-teal" />
              <strong className="font-extrabold">{c.nome}</strong>
              <span className="text-muted">· {phoneMask(c.numero)}</span>
            </li>
          ))}
        </ul>
      )}
      {(error || help) && (
        <p id={`${id}-ajuda`} className={`text-xs ${error ? 'font-bold text-[#B42318]' : 'text-muted'}`}>
          {error || help}
        </p>
      )}
    </div>
  )
}

/** Mostra o texto como o WhatsApp mostra: *negrito*, _itálico_ e quebras de linha. */
export function TextoWhatsapp({ texto, className = '' }: { texto: string; className?: string }) {
  return (
    <div className={`text-sm leading-relaxed whitespace-pre-wrap text-ink ${className}`}>
      {texto.split('\n').map((linha, i) => (
        <span key={i} className="block min-h-[1.2em]">
          {linha.split(/(\*[^*\n]+\*|_[^_\n]+_)/g).map((parte, j) =>
            /^\*[^*]+\*$/.test(parte) ? (
              <strong key={j} className="font-extrabold">
                {parte.slice(1, -1)}
              </strong>
            ) : /^_[^_]+_$/.test(parte) ? (
              <em key={j}>{parte.slice(1, -1)}</em>
            ) : (
              parte
            ),
          )}
        </span>
      ))}
    </div>
  )
}
