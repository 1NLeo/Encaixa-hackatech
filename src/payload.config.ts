import path from 'path'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { pt as adminLanguage } from '@payloadcms/translations/languages/pt'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import { Admins } from './collections/Admins'
import { Media } from './collections/Media'
import { Folders } from './collections/Folders'
import { Tags } from './collections/Tags'
import { Jornada } from './collections/Jornada'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const { DATABASE_URL, PAYLOAD_SECRET, ENCAIXA_MEDIA_DIR } = process.env
if (!DATABASE_URL || !PAYLOAD_SECRET) {
  throw new Error('Configure DATABASE_URL e PAYLOAD_SECRET no ambiente do servidor.')
}

export default buildConfig({
  secret: PAYLOAD_SECRET,
  db: postgresAdapter({
    pool: { connectionString: DATABASE_URL },
    migrationDir: path.resolve(dirname, 'migrations'),
    push: false,
  }),
  admin: {
    user: Admins.slug,
    constrainWidth: true,
    dashboard: {
      widgets: [],
      defaultLayout: [
        { widgetSlug: 'activity', width: 'full' },
        { widgetSlug: 'collections', width: 'full' },
      ],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  i18n: {
    fallbackLanguage: 'pt',
    supportedLanguages: { pt: adminLanguage },
  },
  collections: [
    Admins,
    {
      ...Media,
      upload: { staticDir: path.resolve(ENCAIXA_MEDIA_DIR || 'var/media') },
    },
    Folders,
    Tags,
    Jornada,
  ],
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  localization: {
    locales: [{ code: 'en', label: 'English' }],
    fallback: true,
    defaultLocale: 'en',
  },
})
