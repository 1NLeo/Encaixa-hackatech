import { getPayload } from 'payload'
import config from '../payload.config'
import { demoScope } from '../lib/jornada'
import { demoVizinhanca as state } from '../lib/demo-vizinhanca'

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

  if (existing.docs.length && process.env.SEED_ATUALIZAR !== '1') {
    payload.logger.info('A unidade de demonstração já existe. Use SEED_ATUALIZAR=1 para regravar.')
  } else if (existing.docs.length) {
    await payload.update({
      collection,
      id: existing.docs[0].id,
      overrideAccess: true,
      data: { label: state.name, state, revision: (Number(existing.docs[0].revision) || 0) + 1 },
    })
    payload.logger.info('Unidade de demonstração atualizada (Restaurante Vizinhança).')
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
