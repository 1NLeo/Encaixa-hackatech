'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import {
  desconectarWhatsapp,
  encaixaSlogan,
  enviarWhatsapp,
  getDestinoWhatsapp,
  phoneMask,
  qrWhatsapp,
  setDestinoWhatsapp,
  validPhone,
  whatsappLink,
} from '@/lib/whatsapp'
import { Icon, panel, primary, secondary, tag, Title } from './ui'
import { PhoneField, contatosDaEquipe } from './phone-field'
import { useWorkspace } from './workspace'

const mensagemTeste = [
  '*Encaixa* 🧩',
  'Olá! O WhatsApp da empresa está *conectado* ✅',
  '',
  'A partir de agora, cada pessoa da equipe recebe aqui o aviso quando a escala dela mudar.',
  '',
  `_${encaixaSlogan}_`,
].join('\n')

export function ConnectWhatsapp() {
  const { whatsapp, atualizarWhatsapp, servidorWhatsapp, state } = useWorkspace()
  const pessoas = state?.people ?? []
  const contatos = contatosDaEquipe(pessoas)
  const [qr, setQr] = useState<string | null>(null)
  const [numero, setNumero] = useState('')
  const [salvo, setSalvo] = useState('')
  const [resultado, setResultado] = useState('')
  const [falhou, setFalhou] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const operacao = useRef(false)

  useEffect(() => {
    const destino = getDestinoWhatsapp()
    setNumero(destino)
    setSalvo(destino)
  }, [])

  useEffect(() => {
    setQr(null)
    if (whatsapp.status !== 'aguardando_qr') return
    let ativo = true
    let timer: ReturnType<typeof setTimeout>
    async function consultar() {
      try {
        const dados = await qrWhatsapp()
        if (!ativo) return
        setQr(dados.qrDataUrl)
        if (dados.status !== 'aguardando_qr') atualizarWhatsapp()
      } catch {
        if (ativo) setQr(null)
      }
      if (ativo) timer = setTimeout(consultar, 3000)
    }
    void consultar()
    return () => {
      ativo = false
      clearTimeout(timer)
    }
  }, [whatsapp.status, atualizarWhatsapp, servidorWhatsapp])

  function salvar() {
    if (!validPhone(numero)) return
    try {
      setDestinoWhatsapp(numero)
      setSalvo(numero)
      setResultado('')
      setFalhou(false)
    } catch {
      setResultado('Não foi possível salvar o número neste navegador.')
      setFalhou(true)
    }
  }

  async function executar(acao: 'teste' | 'desconectar') {
    if (operacao.current || (acao === 'teste' && !validPhone(numero))) return
    operacao.current = true
    setOcupado(true)
    setResultado('')
    setFalhou(false)
    try {
      if (acao === 'desconectar') {
        await desconectarWhatsapp()
        atualizarWhatsapp()
        setResultado('Sessão encerrada. Aguarde o novo QR code.')
      } else {
        const resposta = await enviarWhatsapp(numero, [{ nome: 'Teste', texto: mensagemTeste }])
        const erro = resposta.motivo || resposta.erros[0]?.motivo
        if (!resposta.ok || erro) throw new Error(erro || 'Não foi possível enviar a mensagem.')
        setResultado('Mensagem de teste enviada ✓')
      }
    } catch (erro) {
      setFalhou(acao === 'teste')
      setResultado(
        erro instanceof Error ? erro.message : 'Não foi possível falar com o servidor do WhatsApp',
      )
    } finally {
      operacao.current = false
      setOcupado(false)
    }
  }

  const conectado = whatsapp.status === 'conectado'
  const conta = whatsapp.numeroConectado?.replace(/^55(?=\d{10,11}$)/, '') || ''
  return (
    <>
      <Title
        title="Conecte o WhatsApp da empresa"
        subtitle="No celular: WhatsApp → Aparelhos conectados → Conectar aparelho. Depois aponte a câmera para o código."
      />
      <section className={`${panel} max-w-2xl space-y-4 p-5`}>
        <div role="status" className="flex items-center gap-2 text-sm font-bold">
          <Icon
            name={conectado ? 'check' : whatsapp.status === 'fora_do_ar' ? 'warning' : 'clock'}
            size={18}
          />
          {conectado
            ? `WhatsApp conectado${conta ? ': +55 ' + phoneMask(conta) : ''}`
            : whatsapp.status === 'fora_do_ar'
              ? 'Ligue o servidor do WhatsApp no notebook (npm start na pasta encaixa-whatsapp)'
              : whatsapp.status === 'aguardando_qr'
                ? 'Aguardando QR code'
                : 'Aguardando a sessão do WhatsApp'}
        </div>
        {qr && whatsapp.status === 'aguardando_qr' && (
          <img src={qr} alt="QR code para conectar o WhatsApp" width={240} height={240} />
        )}
        {conectado && (
          <div className="flex flex-wrap items-center gap-4">
            <Image
              src="/encaixa-mascote.webp"
              alt="Mascote do Encaixa"
              width={405}
              height={545}
              className="h-28 w-auto"
            />
            <button
              type="button"
              className={`${primary} min-h-11!`}
              disabled={ocupado}
              onClick={() => executar('desconectar')}
            >
              Desconectar
            </button>
          </div>
        )}
        <p className="text-xs text-muted">Use um chip de teste. Esta conexão usa o WhatsApp Web.</p>
      </section>
      {conectado && (
        <section className={`${panel} mt-4 max-w-2xl space-y-3 p-5`}>
          <h2 className="text-lg font-extrabold">2. Quem vai receber as mensagens</h2>
          <PhoneField
            label="Número para a mensagem de teste (com DDD)"
            value={numero}
            onChange={setNumero}
            contatos={contatos}
            help="Digite um número ou o nome de alguém da equipe."
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={`${primary} min-h-11!`}
              disabled={!validPhone(numero)}
              onClick={salvar}
            >
              Salvar número
            </button>
            <button
              type="button"
              className={`${primary} min-h-11!`}
              disabled={ocupado || !validPhone(numero)}
              onClick={() => executar('teste')}
            >
              Enviar mensagem de teste
            </button>
          </div>
          {salvo && (
            <p role="status" className="text-sm font-bold text-teal">
              Número salvo ✓ · {phoneMask(salvo)}
            </p>
          )}
          <Link href="/publicacao" className={`${secondary} min-h-11!`}>
            Ir para a Publicação
          </Link>
        </section>
      )}
      <section className={`${panel} mt-4 max-w-2xl p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">Contatos da equipe</h2>
          <Link href="/equipe" className="text-sm font-bold text-teal underline">
            Editar na Equipe
          </Link>
        </div>
        <p className="mt-1 text-xs text-muted">
          Cada aviso de escala vai para o WhatsApp da própria pessoa.
        </p>
        {pessoas.length ? (
          <ul className="mt-3 divide-y divide-[#e8eef2]">
            {pessoas.map((p) => (
              <li key={p.key} className="flex min-h-11 flex-wrap items-center gap-2 py-2 text-sm">
                <span className="font-extrabold">{p.name}</span>
                {p.whatsapp && validPhone(p.whatsapp) ? (
                  <span className={`${tag} ml-auto bg-[#e7f5f1] text-teal`}>
                    <Icon name="whatsapp" size={14} /> {phoneMask(p.whatsapp)}
                  </span>
                ) : (
                  <span className={`${tag} ml-auto bg-[#f2f4f7] text-muted`}>Sem número</span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm font-bold">Cadastre a equipe na tela Equipe.</p>
        )}
      </section>
      {resultado && (
        <p role="status" className="mt-3 text-sm font-bold">
          {resultado}
        </p>
      )}
      {falhou && validPhone(numero) && (
        <div className="mt-2 flex flex-wrap gap-2">
          <a
            className={`${secondary} min-h-11!`}
            href={whatsappLink(numero, mensagemTeste)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Abrir WhatsApp
          </a>
          <button
            type="button"
            className={`${secondary} min-h-11!`}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(mensagemTeste)
                setResultado('Mensagem copiada.')
              } catch {
                setResultado(mensagemTeste)
              }
            }}
          >
            Copiar mensagem
          </button>
        </div>
      )}
    </>
  )
}
