import {
  changesBetween,
  folgas,
  longDays,
  plainTime,
  shiftTime,
  shortDate,
  shortWeek,
} from './jornada'

export const phoneExample = '(61) 99999-9999'
export const whatsappOpened = 'WhatsApp aberto com a mensagem pronta'
export const encaixaSlogan = 'Quando a escala encaixa, tem dinheiro em caixa'
export const weeklyReport = `Encaixa · Restaurante Vizinhança · Semana 14 a 20/12. Cenário publicado: Reorganizar a equipe. Cobertura: almoço 100%, jantar 100%. Custo semanal: R$ 5.100 (+R$ 100; contratar custaria R$ 5.350). Pessoas com horário alterado: 2, ambas avisadas. ${encaixaSlogan}.`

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
  const changes = person.changes.map(({ day, before, after }) => {
    const when = `${longDays[day].toLowerCase()}, ${shortDate(week, day)}`
    if (before && after && before.start !== after.start)
      return `${when}, entrada às ${plainTime(after.start)} (antes era ${plainTime(before.start)})`
    if (!after) return `${when}, agora é folga`
    if (!before) return `${when}, novo turno às ${plainTime(after.start)}`
    return `${when}, turno ${shiftTime(after)} (antes ${shiftTime(before)})`
  })
  return `Olá, ${person.name.split(' ')[0]}! Aqui é o Encaixa, do ${unit}. Sua escala de ${shortWeek(week)} foi publicada. O que mudou: ${changes.join('; ')}. Suas folgas: ${folgas(person.shifts) || 'nenhuma nesta semana'}. Se algo não funcionar para você, peça revisão pelo app.`
}
