import { getPayload } from 'payload'
import config from '../payload.config'
import { demoScope, makeShift, type Person, type Workspace } from '../lib/jornada'

const role = 'Atendimento'
const workdays = [
  [0, 1, 2, 3, 4],
  [1, 2, 3, 4, 5],
]
const people: Person[] = ['Rafa', 'Alex'].map((name, index) => ({
  key: name.toLowerCase(),
  name,
  role,
  skills: [role],
  hours: 40,
  monthly: 1800,
  charges: 0,
  extras: 0,
  color: index,
  windows: [],
  base: Array.from({ length: 7 }, (_, day) =>
    workdays[index].includes(day) ? makeShift(role, 9, 40) : null,
  ),
}))

const state: Workspace = {
  name: 'Restaurante Encaixa (demonstração)',
  roles: [role],
  people,
  demands: [{ day: 5, start: '12:00', end: '14:00', role, min: 2, goal: 2 }],
  budget: null,
  open: '09:00',
  close: '18:00',
  hirePay: 1800,
  hireRole: role,
  edits: {},
  reviews: [],
  publications: [],
}

const payload = await getPayload({ config })
try {
  const collection = 'jornada-workspaces'
  const existing = await payload.find({
    collection,
    overrideAccess: true,
    where: { scope: { equals: demoScope } },
    limit: 1,
    depth: 0,
  })

  if (existing.docs.length) {
    payload.logger.info('A unidade de demonstração já existe.')
  } else {
    await payload.create({
      collection,
      overrideAccess: true,
      data: { scope: demoScope, label: state.name, revision: 0, state },
    })
    payload.logger.info('Unidade de demonstração criada.')
  }
} finally {
  await payload.destroy()
}
