import { getWhatsAppDemoConfig } from '@/lib/whatsapp-cloud'
import { Publication } from '../publication'

export default function PublicationPage() {
  return <Publication whatsappDemoEnabled={!!getWhatsAppDemoConfig()} />
}
