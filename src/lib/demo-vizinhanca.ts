import {
  baseWeek,
  type Demand,
  type Person,
  type Shift,
  type Window,
  type Workspace,
} from './jornada'

// Demonstração alinhada ao pitch: Restaurante Vizinhança, semana de 14 a 20/12/2026.
// Segunda fechado. Turno dividido: almoço 11h–15h e jantar 18h–22h (8 h de trabalho).
// Referência R$ 5.000 · A Reorganizar R$ 5.100 (Rafa 12h→11h no sábado e Sônia troca a folga)
// · B Contratar meio período R$ 5.350. Sábado no almoço: salão com 2 de 3 na referência.

const dividido = (role: string, inicio = '11:00', fim = '22:00'): Shift => ({
  role,
  start: inicio,
  end: fim,
  pause: '15:00',
  breakMinutes: 180,
})
const rafaSabado: Shift = { role: 'Salão', start: '12:00', end: '23:00', pause: '15:00', breakMinutes: 180 }

function pessoa(
  key: string,
  name: string,
  role: string,
  folga: number,
  color: number,
  extra: Partial<Person> = {},
): Person {
  return {
    key,
    name,
    role,
    skills: [role],
    hours: 40,
    hourly: 12.5,
    monthly: null,
    charges: 0,
    extras: 0,
    color,
    windows: [],
    base: Array.from({ length: 7 }, (_, day) => (day === 0 || day === folga ? null : dividido(role))),
    ...extra,
  }
}

const preferencia = (day: number, start: string, end: string, label: string): Window => ({
  kind: 'preference',
  day,
  start,
  end,
  label,
  origin: 'preference',
})

const rafa = pessoa('rafa', 'Rafa', 'Salão', 3, 0, {
  windows: [preferencia(5, '11:00', '15:00', 'Prefere entrar às 11h no sábado')],
})
rafa.base[5] = rafaSabado

const people: Person[] = [
  rafa,
  pessoa('bia', 'Bia', 'Salão', 4, 1),
  pessoa('diego', 'Diego', 'Salão', 5, 2),
  pessoa('joana', 'Joana', 'Salão', 5, 3, {
    windows: [preferencia(6, '18:00', '22:00', 'Prefere o jantar no domingo')],
  }),
  pessoa('sonia', 'Sônia', 'Salão', 5, 4),
  pessoa('carlos', 'Carlos', 'Cozinha', 1, 0),
  pessoa('marta', 'Marta', 'Cozinha', 2, 1),
  pessoa('pedro', 'Pedro', 'Cozinha', 3, 2),
  pessoa('ana', 'Ana', 'Cozinha', 4, 3),
  pessoa('lucas', 'Lucas', 'Caixa', 1, 4),
]

const demands: Demand[] = [1, 2, 3, 4, 5, 6].flatMap((day) => [
  { day, start: '11:00', end: '15:00', role: 'Salão', min: day === 5 ? 3 : 2, goal: day === 5 ? 3 : 2 },
  { day, start: '18:00', end: '22:00', role: 'Salão', min: 2, goal: 2 },
  { day, start: '11:00', end: '15:00', role: 'Cozinha', min: 2, goal: 2 },
  { day, start: '18:00', end: '22:00', role: 'Cozinha', min: 2, goal: 2 },
])

const reforco: Person = {
  key: 'simulated-hire',
  name: 'Contratação (meio período)',
  role: 'Salão',
  skills: ['Salão'],
  hours: 8,
  hourly: 25,
  monthly: null,
  charges: 0,
  extras: 150,
  color: 4,
  windows: [],
  base: Array.from({ length: 7 }, (_, day) =>
    day === 4 || day === 5
      ? { role: 'Salão', start: '11:00', end: '15:00', pause: '15:00', breakMinutes: 0 }
      : null,
  ),
}

export const demoVizinhanca: Workspace = {
  name: 'Restaurante Vizinhança',
  roles: ['Salão', 'Cozinha', 'Caixa'],
  people,
  demands,
  budget: null,
  open: '10:00',
  close: '23:00',
  hirePay: null,
  hireRole: 'Salão',
  edits: {},
  reviews: [],
  publications: [],
  demo: {
    week: baseWeek,
    manager: 'Lorete',
    dailyLimit: 8,
    reorganizedExtra: 100,
    hire: reforco,
    changes: [
      { person: 'rafa', day: 5, shift: dividido('Salão') },
      { person: 'sonia', day: 5, shift: dividido('Salão') },
      { person: 'sonia', day: 1, shift: null },
    ],
  },
}

