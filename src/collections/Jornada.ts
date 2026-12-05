import { APIError, type Access, type CollectionConfig } from 'payload'
import { demoScope, effort, validWeek, type Workspace } from '../lib/jornada'

const admin: Access = ({ req }) => req.user?.collection === 'admins'
const workspaceKey = /^[a-f0-9]{64}$/
const scoped: Access = ({ req }) => {
  if (req.user?.collection === 'admins') return true
  const scope = req.context.jornadaScope
  return typeof scope === 'string' && (scope === demoScope || workspaceKey.test(scope))
    ? { scope: { equals: scope } }
    : false
}

export const Jornada: CollectionConfig = {
  slug: 'jornada-workspaces',
  labels: { singular: 'Espaço de jornada', plural: 'Espaços de jornada' },
  admin: {
    useAsTitle: 'label',
    group: 'Encaixa',
    defaultColumns: ['label', 'revision', 'updatedAt'],
  },
  access: {
    read: scoped,
    create: ({ req, data }) =>
      req.user?.collection === 'admins' ||
      (typeof req.context.jornadaScope === 'string' &&
        workspaceKey.test(req.context.jornadaScope) &&
        data?.scope === req.context.jornadaScope),
    update: (args) => (args.req.context.jornadaScope === demoScope ? false : scoped(args)),
    delete: admin,
  },
  hooks: {
    beforeChange: [
      ({ data, originalDoc, req, operation }) => {
        if (operation === 'update' && data.scope !== undefined && data.scope !== originalDoc.scope)
          throw new APIError('O identificador do espaço não pode mudar.', 400)
        if (
          req.context.jornadaScope &&
          operation === 'update' &&
          data.revision !== originalDoc.revision + 1
        )
          throw new APIError('O rascunho mudou. Recarregue antes de editar.', 409)
        return data
      },
    ],
  },
  fields: [
    { name: 'label', type: 'text', required: true },
    {
      name: 'scope',
      type: 'text',
      required: true,
      unique: true,
      access: { read: ({ req }) => req.user?.collection === 'admins' },
    },
    { name: 'revision', type: 'number', required: true, defaultValue: 0, min: 0 },
    {
      name: 'state',
      type: 'json',
      required: true,
      label: 'Dados da unidade, cenários e publicações',
      validate: (data: unknown) => {
        const s = data as Workspace | undefined
        if (
          !s ||
          !Array.isArray(s.people) ||
          !Array.isArray(s.roles) ||
          !Array.isArray(s.demands) ||
          !Array.isArray(s.reviews) ||
          !Array.isArray(s.publications) ||
          !s.edits
        )
          return 'Estrutura da jornada inválida.'
        if (
          new Set(s.people.map((p) => p.key)).size !== s.people.length ||
          s.people.some(
            (p) =>
              !s.roles.includes(p.role) ||
              !p.skills.every((r) => s.roles.includes(r)) ||
              p.base.length !== 7,
          )
        )
          return 'Equipe ou habilitações inválidas.'
        if (
          s.demands.some((d) => d.min > d.goal || !s.roles.includes(d.role)) ||
          s.reviews.some((r) => !validWeek(r.week)) ||
          s.publications.some((p) => !validWeek(p.week))
        )
          return 'Cobertura ou período incompatível.'
        if (s.demo?.dailyLimit !== undefined) {
          const shifts = [
            ...s.people.flatMap((p) => p.base),
            ...s.demo.hire.base,
            ...s.demo.changes.map((change) => change.shift),
            ...Object.values(s.edits).flatMap((scenarios) =>
              Object.values(scenarios).flatMap((edits) => edits.map((edit) => edit.shift)),
            ),
            ...s.publications.flatMap((p) =>
              [...p.rows, ...p.previous].flatMap((row) => row.shifts),
            ),
          ]
          if (s.demo.dailyLimit !== 8 || shifts.some((shift) => effort(shift) > 480))
            return 'A escala da demonstração permite até 8h de trabalho por dia.'
        }
        return true
      },
    },
  ],
}
