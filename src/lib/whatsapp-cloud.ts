import 'server-only'

export function getWhatsAppDemoConfig() {
  const token = process.env.WHATSAPP_DEMO_ACCESS_TOKEN?.trim()
  const phoneId = process.env.WHATSAPP_DEMO_PHONE_NUMBER_ID?.trim() ?? ''
  const recipient = process.env.WHATSAPP_DEMO_RECIPIENT?.trim() ?? ''
  const version = process.env.WHATSAPP_DEMO_GRAPH_VERSION?.trim() ?? ''
  if (!token || !/^\d+$/.test(phoneId) || !/^[1-9]\d{7,14}$/.test(recipient) || !/^v\d{1,3}\.0$/.test(version))
    return null

  return { token, phoneId, recipient, version }
}

let recentAttempts: number[] = []
const hour = 60 * 60 * 1000

export async function sendWhatsAppDemoMessage(
  config: NonNullable<ReturnType<typeof getWhatsAppDemoConfig>>,
  message: string,
) {
  const now = Date.now()
  recentAttempts = recentAttempts.filter((time) => now - time < hour)
  if (recentAttempts.length >= 5) {
    return { ok: false, error: 'Limite de cinco avisos por hora atingido nesta sessão do servidor.' } as const
  }
  if (now - (recentAttempts.at(-1) ?? 0) < 15_000) {
    return { ok: false, error: 'Aguarde 15 segundos entre tentativas de envio.' } as const
  }

  recentAttempts.push(now)
  try {
    const response = await fetch(`https://graph.facebook.com/${config.version}/${config.phoneId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: config.recipient,
        type: 'text',
        text: { body: message, preview_url: false },
      }),
      signal: AbortSignal.timeout(12_000),
    })
    if (!response.ok) {
      return {
        ok: false,
        error: 'A Meta recusou o aviso. Confira o token, o celular autorizado e a janela da conversa.',
      } as const
    }

    const result = (await response.json()) as { messages?: { id?: string }[] }
    if (result.messages?.[0]?.id) return { ok: true } as const
  } catch {
    return { ok: false, error: 'Não foi possível confirmar o envio. Confira o WhatsApp antes de tentar de novo.' } as const
  }

  return { ok: false, error: 'A API não confirmou que recebeu o aviso.' } as const
}
